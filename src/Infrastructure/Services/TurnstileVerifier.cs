using System.Net.Http.Json;
using System.Text.Json.Serialization;
using ECommerce.Application.Common.Interfaces;
using ECommerce.Infrastructure.Configuration;
using Microsoft.Extensions.Options;

namespace ECommerce.Infrastructure.Services;

public class TurnstileVerifier : ITurnstileVerifier
{
    private readonly TurnstileOptions _options;
    private readonly IHttpClientFactory _httpClientFactory;

    public TurnstileVerifier(IOptions<TurnstileOptions> options, IHttpClientFactory httpClientFactory)
    {
        _options = options.Value;
        _httpClientFactory = httpClientFactory;
    }

    public bool IsEnabled => _options.IsEnabled;
    public string? SiteKey => string.IsNullOrWhiteSpace(_options.SiteKey) ? null : _options.SiteKey.Trim();

    public async Task<bool> VerifyAsync(string? token, string? remoteIp, CancellationToken cancellationToken = default)
    {
        if (!_options.IsEnabled)
            return true;

        if (string.IsNullOrWhiteSpace(token))
            return false;

        var client = _httpClientFactory.CreateClient(nameof(TurnstileVerifier));
        using var content = new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["secret"] = _options.SecretKey!,
            ["response"] = token,
            ["remoteip"] = remoteIp ?? string.Empty,
        });

        using var response = await client.PostAsync(
            "https://challenges.cloudflare.com/turnstile/v0/siteverify",
            content,
            cancellationToken);

        if (!response.IsSuccessStatusCode)
            return false;

        var payload = await response.Content.ReadFromJsonAsync<TurnstileVerifyResponse>(cancellationToken);
        return payload?.Success == true;
    }

    private sealed class TurnstileVerifyResponse
    {
        [JsonPropertyName("success")]
        public bool Success { get; set; }
    }
}
