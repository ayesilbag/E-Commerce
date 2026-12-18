using ECommerce.Application.Common.Interfaces;
using ECommerce.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace ECommerce.WebServer.Endpoints;

public class AuthRegister : EndpointGroupBase
{
    public override void Map(WebApplication app)
    {
        var group = app.MapGroup("/api/auth")
            .WithTags("Auth")
            .WithOpenApi();

        group.MapGet("/turnstile-config", GetTurnstileConfigAsync);
        group.MapPost("/register", RegisterAsync)
            .RequireRateLimiting("fixed");
    }

    private static IResult GetTurnstileConfigAsync(ITurnstileVerifier turnstile)
    {
        if (!turnstile.IsEnabled || string.IsNullOrWhiteSpace(turnstile.SiteKey))
        {
            return Results.Ok(new { success = true, data = new { enabled = false, siteKey = (string?)null } });
        }

        return Results.Ok(new
        {
            success = true,
            data = new { enabled = true, siteKey = turnstile.SiteKey }
        });
    }

    private static async Task<IResult> RegisterAsync(
        [FromBody] StoreRegisterRequest request,
        HttpContext httpContext,
        UserManager<ApplicationUser> userManager,
        ITurnstileVerifier turnstile,
        CancellationToken cancellationToken)
    {
        var errors = ValidateRequest(request);
        if (errors.Count > 0)
        {
            return Results.ValidationProblem(errors);
        }

        var remoteIp = httpContext.Connection.RemoteIpAddress?.ToString();
        if (!await turnstile.VerifyAsync(request.TurnstileToken, remoteIp, cancellationToken))
        {
            return Results.ValidationProblem(new Dictionary<string, string[]>
            {
                ["turnstileToken"] = ["İnsan doğrulaması başarısız. Lütfen tekrar deneyin."]
            });
        }

        var existing = await userManager.FindByEmailAsync(request.Email.Trim());
        if (existing is not null)
        {
            return Results.ValidationProblem(new Dictionary<string, string[]>
            {
                ["email"] = ["Bu e-posta adresi zaten kayıtlı."]
            });
        }

        var user = new ApplicationUser
        {
            UserName = request.Email.Trim(),
            Email = request.Email.Trim(),
            FullName = $"{request.FirstName.Trim()} {request.LastName.Trim()}".Trim(),
            MarketingConsent = request.MarketingConsent,
            EmailConfirmed = false,
        };

        var result = await userManager.CreateAsync(user, request.Password);
        if (!result.Succeeded)
        {
            return Results.ValidationProblem(result.Errors
                .GroupBy(e => e.Code)
                .ToDictionary(g => g.Key, g => g.Select(e => e.Description).ToArray()));
        }

        return Results.Ok(new { success = true });
    }

    private static Dictionary<string, string[]> ValidateRequest(StoreRegisterRequest request)
    {
        var errors = new Dictionary<string, List<string>>();

        void Add(string key, string message)
        {
            if (!errors.TryGetValue(key, out var list))
            {
                list = [];
                errors[key] = list;
            }

            list.Add(message);
        }

        if (string.IsNullOrWhiteSpace(request.FirstName))
            Add(nameof(request.FirstName), "Ad gereklidir.");
        if (string.IsNullOrWhiteSpace(request.LastName))
            Add(nameof(request.LastName), "Soyad gereklidir.");
        if (string.IsNullOrWhiteSpace(request.Email))
            Add(nameof(request.Email), "E-posta gereklidir.");
        if (string.IsNullOrWhiteSpace(request.Password))
            Add(nameof(request.Password), "Şifre gereklidir.");
        if (request.Password != request.ConfirmPassword)
            Add(nameof(request.ConfirmPassword), "Şifreler eşleşmiyor.");
        if (!request.KvkkAccepted)
            Add(nameof(request.KvkkAccepted), "Kişisel verilerin korunması metnini kabul etmelisiniz.");

        return errors.ToDictionary(pair => pair.Key, pair => pair.Value.ToArray());
    }

    public sealed class StoreRegisterRequest
    {
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public string ConfirmPassword { get; set; } = string.Empty;
        public bool KvkkAccepted { get; set; }
        public bool MarketingConsent { get; set; }
        public string? TurnstileToken { get; set; }
    }
}
