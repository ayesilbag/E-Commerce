namespace ECommerce.Infrastructure.Configuration;

public class TurnstileOptions
{
    public const string SectionName = "Turnstile";

    public string? SiteKey { get; set; }
    public string? SecretKey { get; set; }

    public bool IsEnabled => !string.IsNullOrWhiteSpace(SecretKey);
}
