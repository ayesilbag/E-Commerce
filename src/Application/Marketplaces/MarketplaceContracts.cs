using ECommerce.Domain.Entities;
using ECommerce.Domain.Enums;

namespace ECommerce.Application.Marketplaces;

public class MarketplaceAccountDto
{
    public required string Id { get; set; }
    public required string Provider { get; set; }
    public required string Name { get; set; }
    public required string SellerId { get; set; }
    public required string ApiKey { get; set; }
    public bool HasApiSecret { get; set; }
    public bool IsSandbox { get; set; }
    public bool IsActive { get; set; }
    public bool AutoSyncProducts { get; set; }
    public bool AutoSyncStockOnOrder { get; set; }
    public string? DefaultBrandId { get; set; }
    public string? DefaultCategoryId { get; set; }
    public int? DefaultCargoCompanyId { get; set; }
    public int DefaultVatRate { get; set; }
    public decimal PriceMarkupPercent { get; set; }
    public string? ImageBaseUrl { get; set; }
    public DateTimeOffset? LastSyncAt { get; set; }
    public string? LastSyncStatus { get; set; }
    public string? LastSyncMessage { get; set; }
}

public class MarketplaceSyncLogDto
{
    public required string Id { get; set; }
    public required string MarketplaceAccountId { get; set; }
    public required string Provider { get; set; }
    public required string Action { get; set; }
    public bool Success { get; set; }
    public int ItemsProcessed { get; set; }
    public string? BatchRequestId { get; set; }
    public string? Message { get; set; }
    public string? ResponseSnippet { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}

public class MarketplaceOperationResult
{
    public bool Success { get; set; }
    public int ItemsProcessed { get; set; }
    public string? BatchRequestId { get; set; }
    public required string Message { get; set; }
    public string? ResponseSnippet { get; set; }
}

public interface IMarketplaceClient
{
    MarketplaceProvider Provider { get; }

    Task<MarketplaceOperationResult> TestConnectionAsync(
        MarketplaceAccount account,
        CancellationToken cancellationToken);

    Task<MarketplaceOperationResult> SyncProductsAsync(
        MarketplaceAccount account,
        IReadOnlyList<Product> products,
        CancellationToken cancellationToken);

    Task<MarketplaceOperationResult> SyncInventoryAsync(
        MarketplaceAccount account,
        IReadOnlyList<Product> products,
        CancellationToken cancellationToken);
}

public interface IMarketplaceSyncService
{
    Task<MarketplaceOperationResult> TestConnectionAsync(string accountId, CancellationToken cancellationToken);
    Task<MarketplaceOperationResult> SyncProductsAsync(string accountId, IReadOnlyList<string>? productIds, CancellationToken cancellationToken);
    Task<MarketplaceOperationResult> SyncInventoryAsync(string accountId, IReadOnlyList<string>? productIds, CancellationToken cancellationToken);
    Task AutoSyncProductsAsync(IReadOnlyList<string> productIds, bool inventoryOnly, CancellationToken cancellationToken);
}

public static class MarketplaceRules
{
    public static MarketplaceAccountDto ToDto(MarketplaceAccount account) => new()
    {
        Id = account.Id,
        Provider = account.Provider.ToString(),
        Name = account.Name,
        SellerId = account.SellerId,
        ApiKey = account.ApiKey,
        HasApiSecret = !string.IsNullOrWhiteSpace(account.ApiSecret),
        IsSandbox = account.IsSandbox,
        IsActive = account.IsActive,
        AutoSyncProducts = account.AutoSyncProducts,
        AutoSyncStockOnOrder = account.AutoSyncStockOnOrder,
        DefaultBrandId = account.DefaultBrandId,
        DefaultCategoryId = account.DefaultCategoryId,
        DefaultCargoCompanyId = account.DefaultCargoCompanyId,
        DefaultVatRate = account.DefaultVatRate,
        PriceMarkupPercent = account.PriceMarkupPercent,
        ImageBaseUrl = account.ImageBaseUrl,
        LastSyncAt = account.LastSyncAt,
        LastSyncStatus = account.LastSyncStatus,
        LastSyncMessage = account.LastSyncMessage
    };

    public static MarketplaceSyncLogDto ToLogDto(MarketplaceSyncLog log) => new()
    {
        Id = log.Id,
        MarketplaceAccountId = log.MarketplaceAccountId,
        Provider = log.Provider.ToString(),
        Action = log.Action,
        Success = log.Success,
        ItemsProcessed = log.ItemsProcessed,
        BatchRequestId = log.BatchRequestId,
        Message = log.Message,
        ResponseSnippet = log.ResponseSnippet,
        CreatedAt = log.CreatedAt
    };

    public static decimal ApplyMarkup(decimal price, decimal markupPercent)
    {
        if (markupPercent == 0m) return Math.Round(price, 2, MidpointRounding.AwayFromZero);
        return Math.Round(price * (1m + (markupPercent / 100m)), 2, MidpointRounding.AwayFromZero);
    }

    public static string ResolveImageUrl(string imageUrl, string? imageBaseUrl)
    {
        if (string.IsNullOrWhiteSpace(imageUrl)) return string.Empty;
        var trimmed = imageUrl.Trim();
        if (trimmed.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
            trimmed.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
        {
            return trimmed;
        }

        var baseUrl = string.IsNullOrWhiteSpace(imageBaseUrl)
            ? "https://e-commerce.digitalep.net"
            : imageBaseUrl.Trim().TrimEnd('/');

        return trimmed.StartsWith('/') ? $"{baseUrl}{trimmed}" : $"{baseUrl}/{trimmed}";
    }

    public static string ResolveBarcode(Product product) =>
        !string.IsNullOrWhiteSpace(product.Barcode) ? product.Barcode.Trim() : product.Sku.Trim();

    public static string Truncate(string? value, int maxLength = 2000)
    {
        if (string.IsNullOrEmpty(value)) return string.Empty;
        return value.Length <= maxLength ? value : value[..maxLength];
    }
}
