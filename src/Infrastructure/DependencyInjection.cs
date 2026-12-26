using System.Text;
using Amazon.BedrockRuntime;
using Amazon.S3;
using Amazon.SimpleEmail;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using ECommerce.Application.Common.Configuration;
using ECommerce.Application.Common.Interfaces;
using ECommerce.Domain.Constants;
using ECommerce.Infrastructure.Configuration;
using ECommerce.Infrastructure.Data;
using ECommerce.Infrastructure.Email;
using ECommerce.Infrastructure.Data.Interceptors;
using ECommerce.Infrastructure.Identity;
using ECommerce.Infrastructure.Marketplaces;
using ECommerce.Infrastructure.Payments;
using ECommerce.Infrastructure.Services;
using ECommerce.Application.Marketplaces;
using ECommerce.Application.Payments;

namespace ECommerce.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructureServices(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection");

        Guard.Against.Null(connectionString, message: "Connection string 'DefaultConnection' not found.");

        services.AddScoped<ISaveChangesInterceptor, AuditableEntityInterceptor>();
        services.AddScoped<ISaveChangesInterceptor, DispatchDomainEventsInterceptor>();

        services.AddDbContext<ApplicationDbContext>((sp, options) =>
        {
            options.AddInterceptors(sp.GetServices<ISaveChangesInterceptor>());
            options.UseSqlServer(connectionString, sqlServerOptions =>
            {
                sqlServerOptions.CommandTimeout(300);
                sqlServerOptions.EnableRetryOnFailure(3);
                sqlServerOptions.UseQuerySplittingBehavior(QuerySplittingBehavior.SplitQuery);
            });
        });

        services.AddScoped<IApplicationDbContext>(provider => provider.GetRequiredService<ApplicationDbContext>());

        services.AddScoped<ApplicationDbContextInitialiser>();

        services.AddAuthentication()
            .AddBearerToken(IdentityConstants.BearerScheme);

        services.AddAuthorizationBuilder()
           .AddPolicy(Policies.CanPurge, policy => policy.RequireRole(Roles.Administrator))
           .AddPolicy(Policies.Admin, policy => policy.RequireRole(Roles.Administrator));

        services
            .AddIdentityCore<ApplicationUser>()
            .AddRoles<IdentityRole>()
            .AddEntityFrameworkStores<ApplicationDbContext>()
            .AddApiEndpoints();

        services.AddSingleton(TimeProvider.System);
        services.AddTransient<IIdentityService, IdentityService>();

        services.AddAuthorizationBuilder()
           .AddPolicy(Policies.CanPurge, policy => policy.RequireRole(Roles.Administrator));

        services.AddDefaultAWSOptions(configuration.GetAWSOptions());

        services.AddAWSService<IAmazonSimpleEmailService>();
        services.AddSingleton<ISESService, SESService>();

        services.AddAWSService<IAmazonBedrockRuntime>();

        services.AddFluentEmail(configuration);
        services.AddSingleton<EmailTemplateRenderer>();
        services.AddSingleton<IEmailSender<ApplicationUser>, FluentEmailSender>();

        services.Configure<RateLimitSettings>(configuration.GetSection("RateLimitSettings"));

        services.AddSingleton<IRateLimitService, RateLimitService>();

        // S3 Service
        services.Configure<S3Options>(configuration.GetSection("S3Settings"));
        services.AddAWSService<IAmazonS3>();
        services.AddScoped<IS3Service, S3Service>();

        services.Configure<PaymentsOptions>(configuration.GetSection(PaymentsOptions.SectionName));
        services.Configure<TurnstileOptions>(configuration.GetSection(TurnstileOptions.SectionName));
        services.AddHttpClient(nameof(TurnstileVerifier));
        services.AddSingleton<ITurnstileVerifier, TurnstileVerifier>();
        services.AddScoped<IPaymentClientResolver, PaymentClientResolver>();
        services.AddScoped<IIyzicoCheckoutService, IyzicoCheckoutService>();

        services.AddHttpClient(nameof(TrendyolMarketplaceClient));
        services.AddHttpClient(nameof(HepsiburadaMarketplaceClient));
        services.AddScoped<IMarketplaceClient, TrendyolMarketplaceClient>();
        services.AddScoped<IMarketplaceClient, HepsiburadaMarketplaceClient>();
        services.AddScoped<IMarketplaceSyncService, MarketplaceSyncService>();

        return services;
    }

    public static void AddFluentEmail(this IServiceCollection services,
         IConfiguration configuration)
    {
        var smtpSettings = configuration.GetSection("SMTPSettings");

        var defaultFromEmail = smtpSettings["DefaultFromEmail"];
        var defaultFromName = smtpSettings["DefaultFromName"];
        var host = smtpSettings["Host"];
        var port = smtpSettings.GetValue<int>("Port");
        var username = smtpSettings["Username"];
        var password = smtpSettings["Password"];

        services.AddFluentEmail(defaultFromEmail, defaultFromName)
            .AddSmtpSender(host, port, username, password);
    }
}
