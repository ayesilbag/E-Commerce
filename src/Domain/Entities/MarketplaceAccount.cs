using ECommerce.Domain.Enums;

namespace ECommerce.Domain.Entities;

/// <summary>Marketplace seller account configuration (Trendyol, Hepsiburada).</summary>
public class MarketplaceAccount : BaseEntity
{
    public MarketplaceProvider Provider { get; set; }

    public required string Name { get; set; }

    /// <summary>Trendyol SupplierId or Hepsiburada MerchantId.</summary>
    public required string SellerId { get; set; }

    /// <summary>Trendyol API Key or Hepsiburada API Username.</summary>
    public required string ApiKey { get; set; }

    /// <summary>Trendyol API Secret or Hepsiburada API Password/Secret.</summary>
    public required string ApiSecret { get; set; }

    public bool IsSandbox { get; set; } = true;

    public bool IsActive { get; set; } = true;

    /// <summary>Automatically push product changes to this marketplace when saved in Admin.</summary>
    public bool AutoSyncProducts { get; set; } = true;

    /// <summary>Automatically push updated stock when an order is placed or cancelled.</summary>
    public bool AutoSyncStockOnOrder { get; set; } = true;

    /// <summary>Trendyol BrandId (numeric) or Hepsiburada default brand name.</summary>
    public string? DefaultBrandId { get; set; }

    /// <summary>Trendyol CategoryId or Hepsiburada CategoryId.</summary>
    public string? DefaultCategoryId { get; set; }

    /// <summary>Trendyol CargoCompanyId (e.g. 10=MNG, 17=Trendyol Express).</summary>
    public int? DefaultCargoCompanyId { get; set; }

    public int DefaultVatRate { get; set; } = 20;

    /// <summary>Optional percentage markup added to storefront price for marketplace listings.</summary>
    public decimal PriceMarkupPercent { get; set; } = 0;

    /// <summary>Public HTTPS base URL for relative /uploads/... product images.</summary>
    public string? ImageBaseUrl { get; set; }

    public DateTimeOffset? LastSyncAt { get; set; }

    public string? LastSyncStatus { get; set; }

    public string? LastSyncMessage { get; set; }
}
