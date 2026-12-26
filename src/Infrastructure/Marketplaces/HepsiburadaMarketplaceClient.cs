using System.Globalization;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Xml.Linq;
using ECommerce.Application.Marketplaces;
using ECommerce.Domain.Entities;
using ECommerce.Domain.Enums;

namespace ECommerce.Infrastructure.Marketplaces;

/// <summary>Hepsiburada Merchant API client (Catalog product import, Listing inventory/price upload, connection test).</summary>
public class HepsiburadaMarketplaceClient(IHttpClientFactory httpClientFactory) : IMarketplaceClient
{
    public MarketplaceProvider Provider => MarketplaceProvider.Hepsiburada;

    private static string GetListingBaseUrl(MarketplaceAccount account) =>
        account.IsSandbox ? "https://listing-external-sit.hepsiburada.com" : "https://listing-external.hepsiburada.com";

    private static string GetCatalogBaseUrl(MarketplaceAccount account) =>
        account.IsSandbox ? "https://mpop-sit.hepsiburada.com" : "https://mpop.hepsiburada.com";

    private HttpClient CreateClient(MarketplaceAccount account)
    {
        var client = httpClientFactory.CreateClient(nameof(HepsiburadaMarketplaceClient));
        client.Timeout = TimeSpan.FromSeconds(30);

        var basicToken = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{account.ApiKey}:{account.ApiSecret}"));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Basic", basicToken);
        client.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", $"{account.SellerId}_dev");
        client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        return client;
    }

    public async Task<MarketplaceOperationResult> TestConnectionAsync(
        MarketplaceAccount account,
        CancellationToken cancellationToken)
    {
        using var client = CreateClient(account);
        var url = $"{GetListingBaseUrl(account)}/listings/merchantid/{Uri.EscapeDataString(account.SellerId)}?offset=0&limit=1";

        using var response = await client.GetAsync(url, cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);

        if (response.IsSuccessStatusCode)
        {
            return new MarketplaceOperationResult
            {
                Success = true,
                ItemsProcessed = 0,
                Message = "Hepsiburada API bağlantısı başarılı.",
                ResponseSnippet = MarketplaceRules.Truncate(body)
            };
        }

        return new MarketplaceOperationResult
        {
            Success = false,
            ItemsProcessed = 0,
            Message = $"Hepsiburada bağlantı hatası (HTTP {(int)response.StatusCode}). Merchant ID, API Kullanıcı Adı ve Servis Anahtarını kontrol edin.",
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

        if (!int.TryParse(account.DefaultCategoryId, out var categoryId) || categoryId <= 0)
        {
            return new MarketplaceOperationResult
            {
                Success = false,
                ItemsProcessed = 0,
                Message = "Hepsiburada ürün gönderimi için geçerli bir sayısal Varsayılan Kategori ID (categoryId) girilmelidir."
            };
        }

        var defaultBrand = string.IsNullOrWhiteSpace(account.DefaultBrandId) ? "Genel" : account.DefaultBrandId.Trim();
        var vatRate = account.DefaultVatRate is >= 0 and <= 20 ? account.DefaultVatRate : 20;

        var payloadItems = products.Select(product =>
        {
            var price = MarketplaceRules.ApplyMarkup(product.Price, account.PriceMarkupPercent);
            var priceStr = price.ToString("0.00", CultureInfo.GetCultureInfo("tr-TR"));
            var images = (product.Images.Length > 0 ? product.Images : new[] { product.Image })
                .Select(img => MarketplaceRules.ResolveImageUrl(img, account.ImageBaseUrl))
                .Where(u => !string.IsNullOrWhiteSpace(u))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .Take(5)
                .ToArray();

            var attributes = new Dictionary<string, object>
            {
                ["merchantSku"] = product.Sku,
                ["VaryantGroupID"] = product.Sku,
                ["Barcode"] = MarketplaceRules.ResolveBarcode(product),
                ["UrunAdi"] = product.Name,
                ["UrunAciklamasi"] = string.IsNullOrWhiteSpace(product.Description) ? product.Name : product.Description,
                ["marka"] = defaultBrand,
                ["GarantiSuresi"] = 24,
                ["kg"] = "1",
                ["tax_vat_rate"] = vatRate.ToString(CultureInfo.InvariantCulture),
                ["price"] = priceStr,
                ["stock"] = Math.Max(0, product.Stock).ToString(CultureInfo.InvariantCulture)
            };

            for (var i = 0; i < images.Length; i++)
            {
                attributes[$"Image{i + 1}"] = images[i];
            }

            return new
            {
                categoryId,
                merchant = account.SellerId,
                attributes
            };
        }).ToArray();

        var jsonBytes = Encoding.UTF8.GetBytes(JsonSerializer.Serialize(payloadItems));

        using var client = CreateClient(account);
        using var form = new MultipartFormDataContent();
        using var fileContent = new ByteArrayContent(jsonBytes);
        fileContent.Headers.ContentType = new MediaTypeHeaderValue("application/json");
        form.Add(fileContent, "file", "products.json");

        var url = $"{GetCatalogBaseUrl(account)}/product/api/products/import?version=1";
        using var response = await client.PostAsync(url, form, cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);

        var trackingId = TryExtractTrackingId(body);

        if (response.IsSuccessStatusCode)
        {
            return new MarketplaceOperationResult
            {
                Success = true,
                ItemsProcessed = payloadItems.Length,
                BatchRequestId = trackingId,
                Message = $"{payloadItems.Length} ürün Hepsiburada'ya gönderildi." + (trackingId is not null ? $" (Takip No: {trackingId})" : string.Empty),
                ResponseSnippet = MarketplaceRules.Truncate(body)
            };
        }

        return new MarketplaceOperationResult
        {
            Success = false,
            ItemsProcessed = 0,
            BatchRequestId = trackingId,
            Message = $"Hepsiburada ürün gönderimi başarısız (HTTP {(int)response.StatusCode}).",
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

        var trCulture = CultureInfo.GetCultureInfo("tr-TR");
        var listingsXml = new XDocument(
            new XDeclaration("1.0", "utf-8", "yes"),
            new XElement("listings",
                products.Select(product =>
                {
                    var price = MarketplaceRules.ApplyMarkup(product.Price, account.PriceMarkupPercent);
                    return new XElement("listing",
                        new XElement("MerchantSku", product.Sku),
                        new XElement("ProductName", product.Name),
                        new XElement("Price", price.ToString("0.00", trCulture)),
                        new XElement("AvailableStock", Math.Max(0, product.Stock).ToString(CultureInfo.InvariantCulture)),
                        new XElement("DispatchTime", "2"),
                        new XElement("CargoCompany1", "Yurtiçi Kargo")
                    );
                })
            )
        );

        var xmlPayload = listingsXml.Declaration + Environment.NewLine + listingsXml.Root;

        using var client = CreateClient(account);
        var url = $"{GetListingBaseUrl(account)}/listings/merchantid/{Uri.EscapeDataString(account.SellerId)}/inventory-uploads";
        using var content = new StringContent(xmlPayload, Encoding.UTF8, "application/xml");
        using var response = await client.PostAsync(url, content, cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);

        var trackingId = TryExtractTrackingId(body);

        if (response.IsSuccessStatusCode)
        {
            return new MarketplaceOperationResult
            {
                Success = true,
                ItemsProcessed = products.Count,
                BatchRequestId = trackingId,
                Message = $"{products.Count} ürünün stok & fiyatı Hepsiburada'da güncellendi." + (trackingId is not null ? $" (ID: {trackingId})" : string.Empty),
                ResponseSnippet = MarketplaceRules.Truncate(body)
            };
        }

        return new MarketplaceOperationResult
        {
            Success = false,
            ItemsProcessed = 0,
            BatchRequestId = trackingId,
            Message = $"Hepsiburada stok & fiyat güncellemesi başarısız (HTTP {(int)response.StatusCode}).",
            ResponseSnippet = MarketplaceRules.Truncate(body)
        };
    }

    private static string? TryExtractTrackingId(string body)
    {
        try
        {
            using var doc = JsonDocument.Parse(body);
            var root = doc.RootElement;
            if (root.ValueKind == JsonValueKind.Object)
            {
                if (root.TryGetProperty("trackingId", out var t)) return t.GetString();
                if (root.TryGetProperty("id", out var id)) return id.GetString();
                if (root.TryGetProperty("data", out var data) && data.ValueKind == JsonValueKind.Object &&
                    data.TryGetProperty("trackingId", out var dt))
                {
                    return dt.GetString();
                }
            }
        }
        catch
        {
            // ignore non-JSON body
        }
        return null;
    }
}
