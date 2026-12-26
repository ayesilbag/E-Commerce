using ECommerce.Application.Marketplaces;
using ECommerce.Domain.Constants;
using ECommerce.Domain.Entities;
using ECommerce.Domain.Enums;
using ECommerce.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace ECommerce.WebServer.Endpoints;

public class AdminMarketplaces : EndpointGroupBase
{
    public override void Map(WebApplication app)
    {
        var group = app.MapGroup("/api/admin/marketplaces")
            .WithTags("Admin")
            .RequireAuthorization(Policies.Admin);

        group.MapGet("/", ListAsync);
        group.MapPost("/", CreateAsync);
        group.MapPut("/{id}", UpdateAsync);
        group.MapDelete("/{id}", DeleteAsync);
        group.MapPost("/{id}/test", TestConnectionAsync);
        group.MapPost("/{id}/sync-products", SyncProductsAsync);
        group.MapPost("/{id}/sync-inventory", SyncInventoryAsync);
        group.MapGet("/{id}/logs", GetLogsAsync);
    }

    private static async Task<IResult> ListAsync(
        ApplicationDbContext context,
        CancellationToken cancellationToken)
    {
        var accounts = await context.MarketplaceAccounts
            .OrderBy(a => a.Provider)
            .ThenBy(a => a.Name)
            .ToListAsync(cancellationToken);

        return Results.Ok(new
        {
            success = true,
            data = accounts.Select(MarketplaceRules.ToDto)
        });
    }

    private static async Task<IResult> CreateAsync(
        AdminMarketplaceAccountRequest request,
        ApplicationDbContext context,
        CancellationToken cancellationToken)
    {
        var (provider, validationError) = ValidateRequest(request, isUpdate: false);
        if (validationError is not null)
            return validationError;

        var account = new MarketplaceAccount
        {
            Id = Guid.NewGuid().ToString(),
            Provider = provider,
            Name = request.Name!.Trim(),
            SellerId = request.SellerId!.Trim(),
            ApiKey = request.ApiKey!.Trim(),
            ApiSecret = request.ApiSecret!.Trim(),
            IsSandbox = request.IsSandbox,
            IsActive = request.IsActive,
            AutoSyncProducts = request.AutoSyncProducts,
            AutoSyncStockOnOrder = request.AutoSyncStockOnOrder,
            DefaultBrandId = string.IsNullOrWhiteSpace(request.DefaultBrandId) ? null : request.DefaultBrandId.Trim(),
            DefaultCategoryId = string.IsNullOrWhiteSpace(request.DefaultCategoryId) ? null : request.DefaultCategoryId.Trim(),
            DefaultCargoCompanyId = request.DefaultCargoCompanyId,
            DefaultVatRate = request.DefaultVatRate is >= 0 and <= 20 ? request.DefaultVatRate.Value : 20,
            PriceMarkupPercent = request.PriceMarkupPercent ?? 0m,
            ImageBaseUrl = string.IsNullOrWhiteSpace(request.ImageBaseUrl)
                ? "https://e-commerce.digitalep.net"
                : request.ImageBaseUrl.Trim().TrimEnd('/')
        };

        context.MarketplaceAccounts.Add(account);
        await context.SaveChangesAsync(cancellationToken);

        return Results.Created($"/api/admin/marketplaces/{account.Id}", new
        {
            success = true,
            data = MarketplaceRules.ToDto(account)
        });
    }

    private static async Task<IResult> UpdateAsync(
        string id,
        AdminMarketplaceAccountRequest request,
        ApplicationDbContext context,
        CancellationToken cancellationToken)
    {
        var account = await context.MarketplaceAccounts.FirstOrDefaultAsync(a => a.Id == id, cancellationToken);
        if (account is null)
            return Results.NotFound(new { success = false, message = "Pazaryeri hesabı bulunamadı" });

        var (provider, validationError) = ValidateRequest(request, isUpdate: true);
        if (validationError is not null)
            return validationError;

        account.Provider = provider;
        account.Name = request.Name!.Trim();
        account.SellerId = request.SellerId!.Trim();
        account.ApiKey = request.ApiKey!.Trim();
        if (!string.IsNullOrWhiteSpace(request.ApiSecret))
            account.ApiSecret = request.ApiSecret.Trim();
        account.IsSandbox = request.IsSandbox;
        account.IsActive = request.IsActive;
        account.AutoSyncProducts = request.AutoSyncProducts;
        account.AutoSyncStockOnOrder = request.AutoSyncStockOnOrder;
        account.DefaultBrandId = string.IsNullOrWhiteSpace(request.DefaultBrandId) ? null : request.DefaultBrandId.Trim();
        account.DefaultCategoryId = string.IsNullOrWhiteSpace(request.DefaultCategoryId) ? null : request.DefaultCategoryId.Trim();
        account.DefaultCargoCompanyId = request.DefaultCargoCompanyId;
        account.DefaultVatRate = request.DefaultVatRate is >= 0 and <= 20 ? request.DefaultVatRate.Value : account.DefaultVatRate;
        account.PriceMarkupPercent = request.PriceMarkupPercent ?? account.PriceMarkupPercent;
        account.ImageBaseUrl = string.IsNullOrWhiteSpace(request.ImageBaseUrl)
            ? account.ImageBaseUrl
            : request.ImageBaseUrl.Trim().TrimEnd('/');

        await context.SaveChangesAsync(cancellationToken);

        return Results.Ok(new
        {
            success = true,
            data = MarketplaceRules.ToDto(account)
        });
    }

    private static async Task<IResult> DeleteAsync(
        string id,
        ApplicationDbContext context,
        CancellationToken cancellationToken)
    {
        var account = await context.MarketplaceAccounts.FirstOrDefaultAsync(a => a.Id == id, cancellationToken);
        if (account is null)
            return Results.NotFound(new { success = false, message = "Pazaryeri hesabı bulunamadı" });

        var logs = await context.MarketplaceSyncLogs
            .Where(l => l.MarketplaceAccountId == id)
            .ToListAsync(cancellationToken);
        if (logs.Count > 0)
            context.MarketplaceSyncLogs.RemoveRange(logs);

        context.MarketplaceAccounts.Remove(account);
        await context.SaveChangesAsync(cancellationToken);

        return Results.Ok(new { success = true, message = "Pazaryeri hesabı silindi" });
    }

    private static async Task<IResult> TestConnectionAsync(
        string id,
        IMarketplaceSyncService syncService,
        CancellationToken cancellationToken)
    {
        var result = await syncService.TestConnectionAsync(id, cancellationToken);
        return Results.Ok(new { success = result.Success, message = result.Message, data = result });
    }

    private static async Task<IResult> SyncProductsAsync(
        string id,
        MarketplaceSyncRequest? request,
        IMarketplaceSyncService syncService,
        CancellationToken cancellationToken)
    {
        var result = await syncService.SyncProductsAsync(id, request?.ProductIds, cancellationToken);
        return Results.Ok(new { success = result.Success, message = result.Message, data = result });
    }

    private static async Task<IResult> SyncInventoryAsync(
        string id,
        MarketplaceSyncRequest? request,
        IMarketplaceSyncService syncService,
        CancellationToken cancellationToken)
    {
        var result = await syncService.SyncInventoryAsync(id, request?.ProductIds, cancellationToken);
        return Results.Ok(new { success = result.Success, message = result.Message, data = result });
    }

    private static async Task<IResult> GetLogsAsync(
        string id,
        ApplicationDbContext context,
        CancellationToken cancellationToken)
    {
        var logs = await context.MarketplaceSyncLogs
            .Where(l => l.MarketplaceAccountId == id)
            .OrderByDescending(l => l.CreatedAt)
            .Take(30)
            .ToListAsync(cancellationToken);

        return Results.Ok(new
        {
            success = true,
            data = logs.Select(MarketplaceRules.ToLogDto)
        });
    }

    private static (MarketplaceProvider Provider, IResult? Error) ValidateRequest(
        AdminMarketplaceAccountRequest request,
        bool isUpdate)
    {
        if (string.IsNullOrWhiteSpace(request.Provider) ||
            !Enum.TryParse<MarketplaceProvider>(request.Provider.Trim(), ignoreCase: true, out var provider))
        {
            return (MarketplaceProvider.Trendyol, Results.BadRequest(new
            {
                success = false,
                message = "Geçerli bir pazaryeri seçin (Trendyol veya Hepsiburada)."
            }));
        }

        if (string.IsNullOrWhiteSpace(request.Name))
            return (provider, Results.BadRequest(new { success = false, message = "Hesap adı zorunludur." }));

        if (string.IsNullOrWhiteSpace(request.SellerId))
            return (provider, Results.BadRequest(new { success = false, message = "Satıcı / Merchant ID zorunludur." }));

        if (string.IsNullOrWhiteSpace(request.ApiKey))
            return (provider, Results.BadRequest(new { success = false, message = "API Key / Kullanıcı adı zorunludur." }));

        if (!isUpdate && string.IsNullOrWhiteSpace(request.ApiSecret))
            return (provider, Results.BadRequest(new { success = false, message = "API Secret / Servis anahtarı zorunludur." }));

        return (provider, null);
    }
}

public record AdminMarketplaceAccountRequest(
    string? Provider,
    string? Name,
    string? SellerId,
    string? ApiKey,
    string? ApiSecret,
    bool IsSandbox,
    bool IsActive,
    bool AutoSyncProducts,
    bool AutoSyncStockOnOrder,
    string? DefaultBrandId,
    string? DefaultCategoryId,
    int? DefaultCargoCompanyId,
    int? DefaultVatRate,
    decimal? PriceMarkupPercent,
    string? ImageBaseUrl
);

public record MarketplaceSyncRequest(string[]? ProductIds);
