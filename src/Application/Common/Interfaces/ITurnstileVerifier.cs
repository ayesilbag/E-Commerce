namespace ECommerce.Application.Common.Interfaces;

public interface ITurnstileVerifier
{
    bool IsEnabled { get; }
    string? SiteKey { get; }
    Task<bool> VerifyAsync(string? token, string? remoteIp, CancellationToken cancellationToken = default);
}
