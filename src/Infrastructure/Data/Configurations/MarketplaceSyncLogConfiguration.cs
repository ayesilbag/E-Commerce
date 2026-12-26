using ECommerce.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ECommerce.Infrastructure.Data.Configurations;

public class MarketplaceSyncLogConfiguration : IEntityTypeConfiguration<MarketplaceSyncLog>
{
    public void Configure(EntityTypeBuilder<MarketplaceSyncLog> builder)
    {
        builder.ToTable("MarketplaceSyncLogs");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Id).HasMaxLength(128);
        builder.Property(x => x.MarketplaceAccountId).HasMaxLength(128).IsRequired();
        builder.Property(x => x.Action).HasMaxLength(64).IsRequired();
        builder.Property(x => x.BatchRequestId).HasMaxLength(256);
        builder.Property(x => x.Message).HasMaxLength(1000);
        builder.Property(x => x.ResponseSnippet).HasMaxLength(2000);

        builder.HasIndex(x => new { x.MarketplaceAccountId, x.CreatedAt });
    }
}
