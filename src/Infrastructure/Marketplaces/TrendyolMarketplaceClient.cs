using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using ECommerce.Application.Marketplaces;
using ECommerce.Domain.Entities;
using ECommerce.Domain.Enums;

namespace ECommerce.Infrastructure.Marketplaces;

/// <summary>Trendyol Seller API v2 client (product push, inventory/price sync, connection test).</summary>
public class TrendyolMarketplaceClient(IHttpClientFactory httpClientFactory) : IMarketplaceClient
{
    public MarketplaceProvider Provider => MarketplaceProvider.Trendyol;

    private static string GetBaseUrl(MarketplaceAccount account) =>
        account.IsSandbox ? "https://stageapigw.trendyol.com" : "https://apigw.trendyol.com";

    private HttpClient CreateClient(MarketplaceAccount account)
    {
        var client = httpClientFactory.CreateClient(nameof(TrendyolMarketplaceClient));
        client.Timeout = TimeSpan.FromSeconds(30);

        var basicToken = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{account.ApiKey}:{account.ApiSecret}"));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Basic", basicToken);
        client.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", $"{account.SellerId} - SelfIntegration");
        client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        return client;
    }

    public async Task<MarketplaceOperationResult> TestConnectionAsync(
        MarketplaceAccount account,
        CancellationToken cancellationToken)
    {
        using var client = CreateClient(account);
        var url = $"{GetBaseUrl(account)}/integration/product/sellers/{Uri.EscapeDataString(account.SellerId)}/products?page=0&size=1";

        using var response = await client.GetAsync(url, cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);

        if (response.IsSuccessStatusCode)
        {
            return new MarketplaceOperationResult
            {
                Success = true,
                ItemsProcessed = 0,
                Message = "Trendyol API bağlantısı başarılı.",
                ResponseSnippet = MarketplaceRules.Truncate(body)
            };
        }

        return new MarketplaceOperationResult
        {
            Success = false,
            ItemsProcessed = 0,
            Message = $"Trendyol bağlantı hatası (HTTP {(int)response.StatusCode}). Satıcı ID, API Key ve API Secret bilgilerini kontrol edin.",
            ResponseSnippet = MarketplaceRules.Truncate(body)
        };
    }

    public async Task<MarketplaceOperationResult> SyncProductsAsync(
        MarketplaceAccount account,
        IReadOnlyList<Product> products,
        CancellationToken cancellationToken)
    {
        if (products.Count == 0)
        {
            return new MarketplaceOperationResult
            {
                Success = true,
                ItemsProcessed = 0,
                Message = "Gönderilecek aktif ürün bulunamadı."
            };
        }

        if (!int.TryParse(account.DefaultBrandId, out var brandId) || brandId <= 0)
        {
            return new MarketplaceOperationResult
            {
                Success = false,
                ItemsProcessed = 0,
                Message = "Trendyol ürün gönderimi için geçerli bir sayısal Varsayılan Marka ID (brandId) girilmelidir."
            };
        }

        if (!int.TryParse(account.DefaultCategoryId, out var categoryId) || categoryId <= 0)
        {
            return new MarketplaceOperationResult
            {
                Success = false,
                ItemsProcessed = 0,
                Message = "Trendyol ürün gönderimi için geçerli bir sayısal Varsayılan Kategori ID (categoryId) girilmelidir."
            };
        }

        var cargoCompanyId = account.DefaultCargoCompanyId is > 0 ? account.DefaultCargoCompanyId.Value : 10;
        var vatRate = account.DefaultVatRate is >= 0 and <= 20 ? account.DefaultVatRate : 20;

        var items = products.Select(product =>
        {
            var salePrice = MarketplaceRules.ApplyMarkup(product.Price, account.PriceMarkupPercent);
            var listBase = product.OriginalPrice is > 0 && product.OriginalPrice.Value >= product.Price
                ? product.OriginalPrice.Value
                : product.Price;
            var listPrice = MarketplaceRules.ApplyMarkup(listBase, account.PriceMarkupPercent);
            if (listPrice < salePrice) listPrice = salePrice;

            var imageUrls = (product.Images.Length > 0 ? product.Images : new[] { product.Image })
                .Select(img => MarketplaceRules.ResolveImageUrl(img, account.ImageBaseUrl))
                .Where(u => !string.IsNullOrWhiteSpace(u))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .Take(8)
                .Select(u => new { url = u })
                .ToArray();

            var title = product.Name.Length > 100 ? product.Name[..100] : product.Name;
            var description = string.IsNullOrWhiteSpace(product.Description)
                ? product.Name
                : product.Description;

            return new
            {
                barcode = MarketplaceRules.ResolveBarcode(product),
                title,
                productMainId = product.Sku,
                brandId,
                categoryId,
                quantity = Math.Max(0, product.Stock),
                stockCode = product.Sku,
                dimensionalWeight = 1,
                description,
                currencyType = "TRY",
                listPrice,
                salePrice,
                vatRate,
                cargoCompanyId,
                images = imageUrls,
                attributes = Array.Empty<object>()
            };
        }).ToArray();

        using var client = CreateClient(account);
        var url = $"{GetBaseUrl(account)}/integration/product/sellers/{Uri.EscapeDataString(account.SellerId)}/products";
        var json = JsonSerializer.Serialize(new { items });
        using var content = new StringContent(json, Encoding.UTF8, "application/json");
        using var response = await client.PostAsync(url, content, cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);

        var batchId = TryExtractJsonProperty(body, "batchRequestId");

        if (response.IsSuccessStatusCode)
        {
            return new MarketplaceOperationResult
            {
                Success = true,
                ItemsProcessed = items.Length,
                BatchRequestId = batchId,
                Message = $"{items.Length} ürün Trendyol'a gönderildi." + (batchId is not null ? $" (Batch: {batchId})" : string.Empty),
                ResponseSnippet = MarketplaceRules.Truncate(body)
            };
        }

        return new MarketplaceOperationResult
        {
            Success = false,
            ItemsProcessed = 0,
            BatchRequestId = batchId,
            Message = $"Trendyol ürün gönderimi başarısız (HTTP {(int)response.StatusCode}).",
            ResponseSnippet = MarketplaceRules.Truncate(body)
        };
    }

    public async Task<MarketplaceOperationResult> SyncInventoryAsync(
        MarketplaceAccount account,
        IReadOnlyList<Product> products,
        CancellationToken cancellationToken)
    {
        if (products.Count == 0)
        {
            return new MarketplaceOperationResult
            {
                Success = true,
                ItemsProcessed = 0,
                Message = "Güncellenecek aktif ürün bulunamadı."
            };
        }

        var items = products.Select(product =>
        {
            var salePrice = MarketplaceRules.ApplyMarkup(product.Price, account.PriceMarkupPercent);
            var listBase = product.OriginalPrice is > 0 && product.OriginalPrice.Value >= product.Price
                ? product.OriginalPrice.Value
                : product.Price;
            var listPrice = MarketplaceRules.ApplyMarkup(listBase, account.PriceMarkupPercent);
            if (listPrice < salePrice) listPrice = salePrice;

            return new
            {
                barcode = MarketplaceRules.ResolveBarcode(product),
                quantity = Math.Max(0, product.Stock),
                salePrice,
                listPrice
            };
        }).ToArray();

        using var client = CreateClient(account);
        var url = $"{GetBaseUrl(account)}/integration/inventory/sellers/{Uri.EscapeDataString(account.SellerId)}/products/price-and-inventory";
        var json = JsonSerializer.Serialize(new { items });
        using var content = new StringContent(json, Encoding.UTF8, "application/json");
        using var response = await client.PostAsync(url, content, cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);

        var batchId = TryExtractJsonProperty(body, "batchRequestId");

        if (response.IsSuccessStatusCode)
        {
            return new MarketplaceOperationResult
            {
                Success = true,
                ItemsProcessed = items.Length,
                BatchRequestId = batchId,
                Message = $"{items.Length} ürünün stok & fiyatı Trendyol'da güncellendi." + (batchId is not null ? $" (Batch: {batchId})" : string.Empty),
                ResponseSnippet = MarketplaceRules.Truncate(body)
            };
        }

        return new MarketplaceOperationResult
        {
            Success = false,
            ItemsProcessed = 0,
            BatchRequestId = batchId,
            Message = $"Trendyol stok & fiyat güncellemesi başarısız (HTTP {(int)response.StatusCode}).",
            ResponseSnippet = MarketplaceRules.Truncate(body)
        };
    }

    private static string? TryExtractJsonProperty(string json, string propertyName)
    {
        try
        {
            using var doc = JsonDocument.Parse(json);
            if (doc.RootElement.ValueKind == JsonValueKind.Object &&
                doc.RootElement.TryGetProperty(propertyName, out var prop))
            {
                return prop.GetString();
            }
        }
        catch
        {
            // ignore non-JSON body
        }
        return null;
    }
}
