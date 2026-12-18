using System.Text.Json;
using ECommerce.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ECommerce.Infrastructure.Data.Configurations;

public class SiteSettingsConfiguration : IEntityTypeConfiguration<SiteSettings>
{
    private static readonly JsonSerializerOptions JsonOptions = new();

    public void Configure(EntityTypeBuilder<SiteSettings> builder)
    {
        builder.Property(x => x.Code).IsRequired().HasMaxLength(50);
        builder.Property(x => x.Name).IsRequired().HasMaxLength(200);
        builder.Property(x => x.SiteName).IsRequired().HasMaxLength(200);
        builder.Property(x => x.Domain).HasMaxLength(500);
        builder.Property(x => x.LogoUrl).HasMaxLength(500);
        builder.Property(x => x.FaviconUrl).HasMaxLength(500);
        builder.Property(x => x.Address).HasMaxLength(1000);
        builder.Property(x => x.FacebookUrl).HasMaxLength(500);
        builder.Property(x => x.TwitterUrl).HasMaxLength(500);
        builder.Property(x => x.InstagramUrl).HasMaxLength(500);
        builder.Property(x => x.YouTubeUrl).HasMaxLength(500);
        builder.Property(x => x.AboutPageTitle).HasMaxLength(200);
        builder.Property(x => x.AboutPageContent);
        builder.Property(x => x.DeliveryReturnsPageTitle).HasMaxLength(200);
        builder.Property(x => x.DeliveryReturnsPageContent);
        builder.Property(x => x.PrivacyPolicyPageTitle).HasMaxLength(200);
        builder.Property(x => x.PrivacyPolicyPageContent);
        builder.Property(x => x.DistanceSellingAgreementPageTitle).HasMaxLength(200);
        builder.Property(x => x.DistanceSellingAgreementPageContent);
        builder.Property(x => x.PreInformationFormPageTitle).HasMaxLength(200);
        builder.Property(x => x.PreInformationFormPageContent);
        builder.Property(x => x.KvkkPageTitle).HasMaxLength(200);
        builder.Property(x => x.KvkkPageContent);
        builder.Property(x => x.NotificationConsentTitle).HasMaxLength(200);
        builder.Property(x => x.NotificationConsentContent);
        builder.Property(x => x.IyzicoPayLogoUrl).HasMaxLength(500);
        builder.Property(x => x.ThemePrimaryLight).HasMaxLength(20);
        builder.Property(x => x.ThemePrimaryDark).HasMaxLength(20);
        builder.Property(x => x.ThemeFontFamily).HasMaxLength(100);
        builder.Property(x => x.SeoDefaultTitle).HasMaxLength(200);
        builder.Property(x => x.SeoDefaultDescription).HasMaxLength(500);
        builder.Property(x => x.SeoDefaultKeywords).HasMaxLength(500);
        builder.Property(x => x.SeoOgImageUrl).HasMaxLength(500);
        builder.Property(x => x.SeoTwitterHandle).HasMaxLength(100);
        builder.Property(x => x.PageSeoJson);
        builder.Property(x => x.StorefrontContentJson);

        builder.HasIndex(x => x.Code).IsUnique();
        builder.HasIndex(x => new { x.IsActive, x.IsDefault });

        var listComparer = new ValueComparer<List<string>>(
            (a, b) => (a ?? new List<string>()).SequenceEqual(b ?? new List<string>()),
            v => (v ?? new List<string>()).Aggregate(0, (hash, item) => HashCode.Combine(hash, item.GetHashCode())),
            v => (v ?? new List<string>()).ToList());

        builder.Property(x => x.Emails)
            .HasConversion(
                v => JsonSerializer.Serialize(v, JsonOptions),
                v => JsonSerializer.Deserialize<List<string>>(v, JsonOptions) ?? new List<string>())
            .Metadata.SetValueComparer(listComparer);

        builder.Property(x => x.Phones)
            .HasConversion(
                v => JsonSerializer.Serialize(v, JsonOptions),
                v => JsonSerializer.Deserialize<List<string>>(v, JsonOptions) ?? new List<string>())
            .Metadata.SetValueComparer(listComparer);

        builder.Property(x => x.WorkingHours)
            .HasConversion(
                v => JsonSerializer.Serialize(v, JsonOptions),
                v => JsonSerializer.Deserialize<List<string>>(v, JsonOptions) ?? new List<string>())
            .Metadata.SetValueComparer(listComparer);
    }
}
