using ECommerce.Domain.Enums;

namespace ECommerce.Domain.Entities;

public class MarketplaceSyncLog : BaseEntity
{
    public required string MarketplaceAccountId { get; set; }

    public MarketplaceProvider Provider { get; set; }

    public required string Action { get; set; }

    public bool Success { get; set; }

    public int ItemsProcessed { get; set; }

    public string? BatchRequestId { get; set; }

    public string? Message { get; set; }

    public string? ResponseSnippet { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
