using ECommerce.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ECommerce.Infrastructure.Data.Configurations;

public class MarketplaceAccountConfiguration : IEntityTypeConfiguration<MarketplaceAccount>
{
    public void Configure(EntityTypeBuilder<MarketplaceAccount> builder)
    {
        builder.ToTable("MarketplaceAccounts");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Id).HasMaxLength(128);
        builder.Property(x => x.Name).HasMaxLength(200).IsRequired();
        builder.Property(x => x.SellerId).HasMaxLength(128).IsRequired();
        builder.Property(x => x.ApiKey).HasMaxLength(256).IsRequired();
        builder.Property(x => x.ApiSecret).HasMaxLength(512).IsRequired();
        builder.Property(x => x.DefaultBrandId).HasMaxLength(128);
        builder.Property(x => x.DefaultCategoryId).HasMaxLength(128);
        builder.Property(x => x.PriceMarkupPercent).HasPrecision(9, 2);
        builder.Property(x => x.ImageBaseUrl).HasMaxLength(500);
        builder.Property(x => x.LastSyncStatus).HasMaxLength(64);
        builder.Property(x => x.LastSyncMessage).HasMaxLength(1000);
    }
}
