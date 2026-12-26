using Microsoft.AspNetCore.Builder;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace ECommerce.Infrastructure.Data;

public static class MarketplaceSchemaInitializer
{
    public static async Task EnsureMarketplaceTablesAsync(this WebApplication app)
    {
        using var scope = app.Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var logger = scope.ServiceProvider.GetRequiredService<ILogger<ApplicationDbContext>>();

        try
        {
            const string sql = """
                IF OBJECT_ID(N'[dbo].[MarketplaceAccounts]', N'U') IS NULL
                BEGIN
                    CREATE TABLE [dbo].[MarketplaceAccounts] (
                        [Id] NVARCHAR(128) NOT NULL,
                        [Provider] INT NOT NULL,
                        [Name] NVARCHAR(200) NOT NULL,
                        [SellerId] NVARCHAR(128) NOT NULL,
                        [ApiKey] NVARCHAR(256) NOT NULL,
                        [ApiSecret] NVARCHAR(512) NOT NULL,
                        [IsSandbox] BIT NOT NULL DEFAULT 1,
                        [IsActive] BIT NOT NULL DEFAULT 1,
                        [AutoSyncProducts] BIT NOT NULL DEFAULT 1,
                        [AutoSyncStockOnOrder] BIT NOT NULL DEFAULT 1,
                        [DefaultBrandId] NVARCHAR(128) NULL,
                        [DefaultCategoryId] NVARCHAR(128) NULL,
                        [DefaultCargoCompanyId] INT NULL,
                        [DefaultVatRate] INT NOT NULL DEFAULT 20,
                        [PriceMarkupPercent] DECIMAL(9, 2) NOT NULL DEFAULT 0,
                        [ImageBaseUrl] NVARCHAR(500) NULL,
                        [LastSyncAt] DATETIMEOFFSET NULL,
                        [LastSyncStatus] NVARCHAR(64) NULL,
                        [LastSyncMessage] NVARCHAR(1000) NULL,
                        CONSTRAINT [PK_MarketplaceAccounts] PRIMARY KEY ([Id])
                    );
                END;

                IF OBJECT_ID(N'[dbo].[MarketplaceSyncLogs]', N'U') IS NULL
                BEGIN
                    CREATE TABLE [dbo].[MarketplaceSyncLogs] (
                        [Id] NVARCHAR(128) NOT NULL,
                        [MarketplaceAccountId] NVARCHAR(128) NOT NULL,
                        [Provider] INT NOT NULL,
                        [Action] NVARCHAR(64) NOT NULL,
                        [Success] BIT NOT NULL,
                        [ItemsProcessed] INT NOT NULL,
                        [BatchRequestId] NVARCHAR(256) NULL,
                        [Message] NVARCHAR(1000) NULL,
                        [ResponseSnippet] NVARCHAR(2000) NULL,
                        [CreatedAt] DATETIMEOFFSET NOT NULL,
                        CONSTRAINT [PK_MarketplaceSyncLogs] PRIMARY KEY ([Id])
                    );
                    CREATE INDEX [IX_MarketplaceSyncLogs_MarketplaceAccountId_CreatedAt]
                        ON [dbo].[MarketplaceSyncLogs] ([MarketplaceAccountId], [CreatedAt]);
                END;
                """;

            await context.Database.ExecuteSqlRawAsync(sql);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Marketplace tabloları oluşturulurken hata oluştu.");
        }
    }
}
