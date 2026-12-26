using ECommerce.Application.Marketplaces;
using ECommerce.Application.Orders;
using ECommerce.Application.Orders.DTOs;
using ECommerce.Application.Payments;
using ECommerce.Application.Payments.DTOs;
using ECommerce.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using ECommerce.Infrastructure.Identity;

namespace ECommerce.WebServer.Endpoints;

public class Orders : EndpointGroupBase
{
    public override void Map(WebApplication app)
    {
        var group = app.MapGroup("/api/orders")
            .WithTags("Orders");

        group.MapPost("/", CreateOrderAsync);
        group.MapPost("/track", TrackOrderAsync);
        group.MapGet("/", GetOrdersAsync).RequireAuthorization();
        group.MapGet("/{orderId}", GetOrderDetailAsync);
        group.MapPost("/{orderId}/cancel", CancelOrderAsync).RequireAuthorization();
        group.MapPost("/{orderId}/return", ReturnOrderAsync).RequireAuthorization();
    }

    private async Task<IResult> CreateOrderAsync(
        CreateOrderRequest request,
        ApplicationDbContext context,
        UserManager<ApplicationUser> userManager,
        IMarketplaceSyncService marketplaceSync,
        HttpContext httpContext,
        CancellationToken cancellationToken)
    {
        var userId = httpContext.User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!string.IsNullOrEmpty(userId))
            return await CreateAuthenticatedOrderAsync(request, context, marketplaceSync, userId, cancellationToken);

        if (request.ShippingAddress is null || request.Items is null || request.Items.Length == 0)
        {
            return Results.BadRequest(new
            {
                success = false,
                message = "Misafir sipariş için teslimat adresi ve sepet ürünleri gereklidir"
            });
        }

        return await CreateGuestOrderAsync(request, context, marketplaceSync, httpContext, cancellationToken);
    }

    private static async Task<IResult> CreateAuthenticatedOrderAsync(
        CreateOrderRequest request,
        ApplicationDbContext context,
        IMarketplaceSyncService marketplaceSync,
        string userId,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.ShippingAddressId))
            return Results.BadRequest(new { success = false, message = "Teslimat adresi seçilmelidir" });

        // Get cart items
        var cart = await context.Carts
            .Include(c => c.Items)
            .FirstOrDefaultAsync(c => c.UserId == userId, cancellationToken);

        if (cart?.Items == null || cart.Items.Count == 0)
            return Results.BadRequest(new { success = false, message = "Sepet boş" });

        // Get shipping address
        var address = await context.Addresses
            .FirstOrDefaultAsync(a => a.Id == request.ShippingAddressId && a.UserId == userId, cancellationToken);
        if (address is null)
            return Results.BadRequest(new { success = false, message = "Geçersiz adres" });

        return await FinalizeOrderAsync(
            context,
            marketplaceSync,
            userId,
            address,
            cart.Items.Select(i => new GuestOrderItemRequest(i.ProductId, i.Quantity)).ToList(),
            request,
            clearCartItems: cart.Items,
            cancellationToken);
    }

    private static async Task<IResult> CreateGuestOrderAsync(
        CreateOrderRequest request,
        ApplicationDbContext context,
        IMarketplaceSyncService marketplaceSync,
        HttpContext httpContext,
        CancellationToken cancellationToken)
    {
        var shipping = request.ShippingAddress!;
        if (string.IsNullOrWhiteSpace(shipping.FullName) ||
            string.IsNullOrWhiteSpace(shipping.Email) ||
            string.IsNullOrWhiteSpace(shipping.Phone) ||
            string.IsNullOrWhiteSpace(shipping.Address) ||
            string.IsNullOrWhiteSpace(shipping.City) ||
            string.IsNullOrWhiteSpace(shipping.District) ||
            string.IsNullOrWhiteSpace(shipping.PostalCode) ||
            string.IsNullOrWhiteSpace(shipping.Country))
        {
            return Results.BadRequest(new { success = false, message = "Teslimat adresi bilgileri eksik" });
        }

        var orderId = Guid.NewGuid().ToString();
        var guestUserId = GuestOrderRules.CreateGuestUserId(orderId);

        var address = new Domain.Entities.Address
        {
            Id = Guid.NewGuid().ToString(),
            UserId = guestUserId,
            FullName = shipping.FullName.Trim(),
            Email = shipping.Email.Trim(),
            Phone = shipping.Phone.Trim(),
            AddressLine = shipping.Address.Trim(),
            City = shipping.City.Trim(),
            District = shipping.District.Trim(),
            PostalCode = shipping.PostalCode.Trim(),
            Country = shipping.Country.Trim(),
            IsDefault = true,
            Type = Domain.Enums.AddressType.Home
        };

        var lineItems = request.Items!
            .Where(i => !string.IsNullOrWhiteSpace(i.ProductId) && i.Quantity > 0)
            .Select(i => new GuestOrderItemRequest(i.ProductId, i.Quantity))
            .ToList();

        if (lineItems.Count == 0)
            return Results.BadRequest(new { success = false, message = "Sepet boş" });

        var result = await FinalizeOrderAsync(
            context,
            marketplaceSync,
            guestUserId,
            address,
            lineItems,
            request,
            clearCartItems: null,
            cancellationToken,
            orderId);

        if (result is IStatusCodeHttpResult status && status.StatusCode is >= 400)
            return result;

        AppendTrackOrderCookie(httpContext, orderId, guestUserId);

        return result;
    }

    private static async Task<IResult> FinalizeOrderAsync(
        ApplicationDbContext context,
        IMarketplaceSyncService marketplaceSync,
        string userId,
        Domain.Entities.Address address,
        IReadOnlyList<GuestOrderItemRequest> lineItems,
        CreateOrderRequest request,
        ICollection<Domain.Entities.CartItem>? clearCartItems,
        CancellationToken cancellationToken,
        string? orderId = null)
    {
        if (BankAccountRules.IsBankTransfer(request.PaymentMethod.Type))
        {
            var hasActiveAccount = await context.BankAccounts.AnyAsync(a => a.IsActive, cancellationToken);
            if (!hasActiveAccount)
            {
                return Results.BadRequest(new
                {
                    success = false,
                    message = "Havale ile ödeme şu an kullanılamıyor. Lütfen farklı bir ödeme yöntemi seçin."
                });
            }
        }

        if (PaymentClientRules.IsIyzicoPayment(request.PaymentMethod.Type))
        {
            var hasIyzico = await context.PaymentClients.AnyAsync(c => c.IsActive, cancellationToken);
            if (!hasIyzico)
            {
                return Results.BadRequest(new
                {
                    success = false,
                    message = "Kart ile ödeme (iyzico) şu an kullanılamıyor."
                });
            }
        }

        orderId ??= Guid.NewGuid().ToString();

        if (string.IsNullOrEmpty(address.Id))
            address.Id = Guid.NewGuid().ToString();

        var productIds = lineItems.Select(i => i.ProductId).Distinct().ToList();
        var products = await context.Products
            .Where(p => productIds.Contains(p.Id))
            .ToListAsync(cancellationToken);

        foreach (var line in lineItems)
        {
            var product = products.FirstOrDefault(p => p.Id == line.ProductId);
            if (product is null || !product.IsActive)
            {
                return Results.BadRequest(new
                {
                    success = false,
                    error = new { code = "PRODUCT_UNAVAILABLE", message = "Sepetinizdeki bir ürün artık satışta değil." },
                    message = "Sepetinizdeki bir ürün artık satışta değil."
                });
            }

            var requestedQuantity = lineItems.Where(i => i.ProductId == line.ProductId).Sum(i => i.Quantity);
            if (product.Stock < requestedQuantity)
            {
                var msg = product.Stock <= 0
                    ? $"\"{product.Name}\" tükendi."
                    : $"\"{product.Name}\" için yeterli stok yok (Mevcut stok: {product.Stock} adet).";
                return Results.BadRequest(new
                {
                    success = false,
                    error = new { code = "INSUFFICIENT_STOCK", message = msg, productId = product.Id, availableStock = product.Stock },
                    message = msg
                });
            }
        }

        if (GuestOrderRules.IsGuestUserId(userId))
            context.Addresses.Add(address);
        var order = new Domain.Entities.Order
        {
            Id = orderId,
            OrderNumber = $"ORD-{DateTime.UtcNow:yyyyMMdd}-{new Random().Next(1000, 9999)}",
            UserId = userId,
            Status = Domain.Enums.OrderStatus.Pending,
            ShippingAddressId = address.Id,
            ShippingAddress = address,
            ShippingMethod = request.ShippingMethod,
            PaymentMethod = request.PaymentMethod,
            PaymentStatus = Domain.Enums.PaymentStatus.Pending,
            Notes = request.Notes,
            Created = DateTimeOffset.UtcNow,
            ShippingCost = request.ShippingMethod.Cost,
            Items = lineItems.Select(item => new Domain.Entities.OrderItem
            {
                Id = Guid.NewGuid().ToString(),
                ProductId = item.ProductId,
                ProductName = "",
                ProductImage = "",
                Quantity = item.Quantity,
                Price = 0,
                Subtotal = 0
            }).ToList()
        };

        decimal subtotal = 0;

        foreach (var item in order.Items)
        {
            var product = products.FirstOrDefault(p => p.Id == item.ProductId);
            if (product != null)
            {
                item.ProductName = product.Name;
                item.ProductImage = product.Image;
                item.Price = product.Price;
                item.Subtotal = product.Price * item.Quantity;
                subtotal += item.Subtotal;
                product.Stock = Math.Max(0, product.Stock - item.Quantity);
            }
        }

        order.Subtotal = subtotal;
        order.Tax = Math.Round(subtotal * 0.18m, 2);
        order.Total = subtotal + order.Tax + order.ShippingCost - order.DiscountAmount;

        context.Orders.Add(order);

        if (clearCartItems is { Count: > 0 })
            context.CartItems.RemoveRange(clearCartItems);

        await context.SaveChangesAsync(cancellationToken);

        if (productIds.Count > 0)
        {
            await marketplaceSync.AutoSyncProductsAsync(productIds, inventoryOnly: true, cancellationToken);
        }

        var orderDto = MapToOrderDto(order);
        BankTransferInstructionsDto? paymentInstructions = null;
        object? iyzicoPayment = null;

        if (PaymentClientRules.IsIyzicoPayment(request.PaymentMethod.Type))
        {
            iyzicoPayment = new
            {
                type = "iyzico",
                orderId = order.Id,
                message = "Sipariş oluşturuldu. Ödeme için POST /api/payments/iyzico/initialize çağrısı yapın."
            };
        }

        if (BankAccountRules.IsBankTransfer(request.PaymentMethod.Type))
        {
            var accounts = await context.BankAccounts
                .Where(a => a.IsActive)
                .OrderBy(a => a.SortOrder)
                .ThenBy(a => a.BankName)
                .ToListAsync(cancellationToken);

            paymentInstructions = new BankTransferInstructionsDto
            {
                Type = "BankTransfer",
                OrderNumber = order.OrderNumber,
                Message = $"{BankAccountRules.DefaultTransferMessage} Sipariş no: {order.OrderNumber}",
                Accounts = accounts.Select(BankAccountRules.ToDto).ToArray()
            };
        }

        return Results.Created($"/api/orders/{order.Id}", new
        {
            success = true,
            message = "Sipariş başarıyla oluşturuldu",
            data = new { order = orderDto, paymentInstructions, iyzicoPayment }
        });
    }

    private async Task<IResult> GetOrdersAsync(
        ApplicationDbContext context,
        HttpContext httpContext,
        CancellationToken cancellationToken,
        [FromQuery] int page = 1,
        [FromQuery] int limit = 10,
        [FromQuery] string? status = "all")
    {
        var userId = httpContext.User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId))
            return Results.Unauthorized();

        var query = context.Orders
            .Where(o => o.UserId == userId);

        if (status != "all" && Enum.TryParse<Domain.Enums.OrderStatus>(status, true, out var statusEnum))
        {
            query = query.Where(o => o.Status == statusEnum);
        }

        var totalCount = await query.CountAsync(cancellationToken);
        var orders = await query
            .OrderByDescending(o => o.Created)
            .Skip((page - 1) * limit)
            .Take(limit)
            .Select(o => new OrderDto
            {
                Id = o.Id,
                OrderNumber = o.OrderNumber,
                Status = o.Status,
                PaymentStatus = o.PaymentStatus,
                Subtotal = o.Subtotal,
                DiscountAmount = o.DiscountAmount,
                ShippingCost = o.ShippingCost,
                Tax = o.Tax,
                Total = o.Total,
                Created = o.Created.DateTime,
                Items = Array.Empty<OrderItemDto>()
            })
            .ToListAsync(cancellationToken);

        return Results.Ok(new { success = true, data = new { orders, pagination = new { page, limit, total = totalCount, pages = (int)Math.Ceiling((double)totalCount / limit) } } });
    }

    private async Task<IResult> GetOrderDetailAsync(
        string orderId,
        ApplicationDbContext context,
        HttpContext httpContext,
        CancellationToken cancellationToken)
    {
        var userId = httpContext.User.FindFirstValue(ClaimTypes.NameIdentifier);
        TryGetTrackedOrderId(httpContext, out _);

        Domain.Entities.Order? order;

        if (!string.IsNullOrEmpty(userId))
        {
            order = await context.Orders
                .Include(o => o.Items)
                .Include(o => o.ShippingAddress)
                .FirstOrDefaultAsync(o => o.Id == orderId && o.UserId == userId, cancellationToken);
        }
        else if (TryGetTrackedOrderId(httpContext, out var trackedId) &&
                 string.Equals(trackedId, orderId, StringComparison.Ordinal))
        {
            order = await context.Orders
                .Include(o => o.Items)
                .Include(o => o.ShippingAddress)
                .FirstOrDefaultAsync(o => o.Id == orderId, cancellationToken);
        }
        else if (TryGetGuestOrderHeaders(httpContext, out var headerOrderNumber, out var headerEmail))
        {
            order = await context.Orders
                .Include(o => o.Items)
                .Include(o => o.ShippingAddress)
                .FirstOrDefaultAsync(o => o.Id == orderId, cancellationToken);

            var addressEmail = order?.ShippingAddress?.Email?.Trim();
            if (order is null ||
                !string.Equals(order.OrderNumber, headerOrderNumber, StringComparison.OrdinalIgnoreCase) ||
                string.IsNullOrEmpty(addressEmail) ||
                !string.Equals(addressEmail, headerEmail, StringComparison.OrdinalIgnoreCase))
            {
                return Results.Unauthorized();
            }
        }
        else
        {
            return Results.Unauthorized();
        }

        if (order is null)
            return Results.NotFound(new { success = false, message = "Sipariş bulunamadı" });

        var orderDto = MapToOrderDto(order, includeItems: true);
        return Results.Ok(new { success = true, data = new { order = orderDto } });
    }

    private async Task<IResult> CancelOrderAsync(
        string orderId,
        CancelOrderRequest request,
        ApplicationDbContext context,
        IMarketplaceSyncService marketplaceSync,
        HttpContext httpContext,
        CancellationToken cancellationToken)
    {
        var userId = httpContext.User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId))
            return Results.Unauthorized();

        var order = await context.Orders
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == orderId && o.UserId == userId, cancellationToken);

        if (order is null)
            return Results.NotFound(new { success = false, message = "Sipariş bulunamadı" });

        if (order.Status != Domain.Enums.OrderStatus.Pending)
            return Results.BadRequest(new { success = false, message = "Sadece bekleyen siparişler iptal edilebilir" });

        // Restore stock for cancelled order items
        if (order.Items.Count > 0)
        {
            var itemProductIds = order.Items.Select(i => i.ProductId).Distinct().ToList();
            var itemProducts = await context.Products
                .Where(p => itemProductIds.Contains(p.Id))
                .ToListAsync(cancellationToken);

            foreach (var orderItem in order.Items)
            {
                var product = itemProducts.FirstOrDefault(p => p.Id == orderItem.ProductId);
                if (product != null)
                {
                    product.Stock += orderItem.Quantity;
                }
            }
        }

        order.Status = Domain.Enums.OrderStatus.Cancelled;
        order.CancelledAt = DateTime.UtcNow;
        order.CancellationReason = request.Reason;

        await context.SaveChangesAsync(cancellationToken);

        var cancelledProductIds = order.Items.Select(i => i.ProductId).Distinct().ToList();
        if (cancelledProductIds.Count > 0)
        {
            await marketplaceSync.AutoSyncProductsAsync(cancelledProductIds, inventoryOnly: true, cancellationToken);
        }

        return Results.Ok(new { success = true, message = "Sipariş başarıyla iptal edildi", data = new { order = new { id = order.Id, status = order.Status } } });
    }

    private async Task<IResult> ReturnOrderAsync(
        string orderId,
        ReturnOrderRequest request,
        ApplicationDbContext context,
        HttpContext httpContext,
        CancellationToken cancellationToken)
    {
        var userId = httpContext.User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId))
            return Results.Unauthorized();

        var order = await context.Orders
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == orderId && o.UserId == userId, cancellationToken);

        if (order is null)
            return Results.NotFound(new { success = false, error = new { code = "ORDER_NOT_FOUND", message = "Sipariş bulunamadı" } });

        if (order.Status != Domain.Enums.OrderStatus.Delivered && order.Status != Domain.Enums.OrderStatus.Shipped)
            return Results.BadRequest(new { success = false, message = "Sadece teslim edilmiş veya kargoya verilmiş siparişler iade edilebilir" });

        // Create return record (in real implementation, you would have a separate Returns table)
        var returnId = $"RET-{DateTime.UtcNow:yyyyMMdd}-{new Random().Next(1000, 9999)}";

        // Calculate refund amount (simplified - all items)
        var refundAmount = order.Total;

        var response = new
        {
            returnId = returnId,
            status = "pending",
            refundAmount = refundAmount
        };

        return Results.Created($"/api/orders/{orderId}/return", new { success = true, message = "İade talebi oluşturuldu", data = response });
    }

    private async Task<IResult> TrackOrderAsync(
        TrackOrderRequest request,
        ApplicationDbContext context,
        UserManager<ApplicationUser> userManager,
        HttpContext httpContext,
        CancellationToken cancellationToken)
    {
        const string notFoundMessage = "Sipariş bulunamadı. Sipariş numarası ve e-posta adresinizi kontrol edin.";

        var orderNumber = request.OrderNumber?.Trim();
        var email = request.Email?.Trim().ToLowerInvariant();
        if (string.IsNullOrEmpty(orderNumber) || string.IsNullOrEmpty(email))
        {
            return Results.BadRequest(new { success = false, message = "Sipariş numarası ve e-posta gereklidir" });
        }

        var order = await context.Orders
            .Include(o => o.Items)
            .Include(o => o.ShippingAddress)
            .FirstOrDefaultAsync(o => o.OrderNumber == orderNumber, cancellationToken);

        if (order is null)
            return Results.NotFound(new { success = false, message = notFoundMessage });

        var addressEmail = order.ShippingAddress?.Email?.Trim().ToLowerInvariant();
        var matchesAddress = !string.IsNullOrEmpty(addressEmail) && addressEmail == email;

        var matchesUser = false;
        if (!matchesAddress && !GuestOrderRules.IsGuestUserId(order.UserId))
        {
            var user = await userManager.FindByIdAsync(order.UserId);
            matchesUser = user?.Email?.Trim().ToLowerInvariant() == email;
        }

        if (!matchesAddress && !matchesUser)
            return Results.NotFound(new { success = false, message = notFoundMessage });

        AppendTrackOrderCookie(httpContext, order.Id, order.UserId);

        var orderDto = MapToOrderDto(order, includeItems: true);
        return Results.Ok(new { success = true, data = new { order = orderDto } });
    }

    private static bool TryGetTrackedOrderId(HttpContext httpContext, out string orderId)
    {
        orderId = httpContext.Request.Cookies["track_order_id"]
                  ?? httpContext.Request.Cookies["guest_order_id"]
                  ?? string.Empty;
        return !string.IsNullOrEmpty(orderId);
    }

    private static bool TryGetGuestOrderHeaders(HttpContext httpContext, out string orderNumber, out string email)
    {
        orderNumber = httpContext.Request.Headers["X-Order-Number"].FirstOrDefault()?.Trim() ?? string.Empty;
        email = httpContext.Request.Headers["X-Order-Email"].FirstOrDefault()?.Trim() ?? string.Empty;
        return !string.IsNullOrEmpty(orderNumber) && !string.IsNullOrEmpty(email);
    }

    private static void AppendTrackOrderCookie(HttpContext httpContext, string orderId, string? orderUserId = null)
    {
        var isHttps = httpContext.Request.IsHttps;
        var options = new CookieOptions
        {
            HttpOnly = true,
            Secure = isHttps,
            SameSite = isHttps ? SameSiteMode.None : SameSiteMode.Lax,
            MaxAge = TimeSpan.FromDays(7)
        };
        httpContext.Response.Cookies.Append("track_order_id", orderId, options);
        if (orderUserId is not null && GuestOrderRules.IsGuestUserId(orderUserId))
            httpContext.Response.Cookies.Append("guest_order_id", orderId, options);
    }

    private static OrderDto MapToOrderDto(Domain.Entities.Order order, bool includeItems = false)
    {
        return new OrderDto
        {
            Id = order.Id,
            OrderNumber = order.OrderNumber,
            Status = order.Status,
            PaymentStatus = order.PaymentStatus,
            Subtotal = order.Subtotal,
            DiscountAmount = order.DiscountAmount,
            ShippingCost = order.ShippingCost,
            Tax = order.Tax,
            Total = order.Total,
            Created = order.Created.DateTime,
            Items = includeItems ? order.Items.Select(item => new OrderItemDto
            {
                Id = item.Id,
                ProductId = item.ProductId,
                ProductName = item.ProductName,
                ProductImage = item.ProductImage,
                Quantity = item.Quantity,
                Price = item.Price,
                Subtotal = item.Subtotal
            }).ToArray() : Array.Empty<OrderItemDto>()
        };
    }
}

public record CreateOrderRequest(
    string? ShippingAddressId,
    GuestShippingAddressRequest? ShippingAddress,
    GuestOrderItemRequest[]? Items,
    Domain.Entities.ShippingMethod ShippingMethod,
    Domain.Entities.PaymentMethod PaymentMethod,
    string? Notes
);

public record GuestShippingAddressRequest(
    string FullName,
    string Email,
    string Phone,
    string Address,
    string City,
    string District,
    string PostalCode,
    string Country
);

public record GuestOrderItemRequest(string ProductId, int Quantity);

public record TrackOrderRequest(string OrderNumber, string Email);

public record CancelOrderRequest(string Reason);

public record ReturnOrderRequest(
    ReturnItemRequest[] Items,
    string? Notes
);

public record ReturnItemRequest(
    string ItemId,
    int Quantity,
    string Reason
);
