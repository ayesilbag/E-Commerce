using ECommerce.Application.Marketplaces;
using ECommerce.Domain.Entities;
using ECommerce.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace ECommerce.Infrastructure.Marketplaces;

public class MarketplaceSyncService(
    ApplicationDbContext context,
    IEnumerable<IMarketplaceClient> clients,
    ILogger<MarketplaceSyncService> logger) : IMarketplaceSyncService
{
    public async Task<MarketplaceOperationResult> TestConnectionAsync(
        string accountId,
        CancellationToken cancellationToken)
    {
        var account = await context.MarketplaceAccounts
            .FirstOrDefaultAsync(a => a.Id == accountId, cancellationToken);

        if (account is null)
        {
            return new MarketplaceOperationResult
            {
                Success = false,
                Message = "Pazaryeri hesabı bulunamadı."
            };
        }

        var client = ResolveClient(account);
        MarketplaceOperationResult result;
        try
        {
            result = await client.TestConnectionAsync(account, cancellationToken);
        }
        catch (Exception ex)
        {
            result = new MarketplaceOperationResult
            {
                Success = false,
                Message = $"Bağlantı testi sırasında hata: {ex.Message}"
            };
        }

        await RecordLogAsync(account, "TestConnection", result, cancellationToken);
        return result;
    }

    public Task<MarketplaceOperationResult> SyncProductsAsync(
        string accountId,
        IReadOnlyList<string>? productIds,
        CancellationToken cancellationToken) =>
        RunSyncAsync(accountId, productIds, inventoryOnly: false, action: "SyncProducts", cancellationToken);

    public Task<MarketplaceOperationResult> SyncInventoryAsync(
        string accountId,
        IReadOnlyList<string>? productIds,
        CancellationToken cancellationToken) =>
        RunSyncAsync(accountId, productIds, inventoryOnly: true, action: "SyncInventory", cancellationToken);

    public async Task AutoSyncProductsAsync(
        IReadOnlyList<string> productIds,
        bool inventoryOnly,
        CancellationToken cancellationToken)
    {
        if (productIds.Count == 0) return;

        try
        {
            var accounts = await context.MarketplaceAccounts
                .Where(a => a.IsActive && (inventoryOnly ? a.AutoSyncStockOnOrder : a.AutoSyncProducts))
                .ToListAsync(cancellationToken);

            if (accounts.Count == 0) return;

            var products = await context.Products
                .Where(p => !p.IsDeleted && productIds.Contains(p.Id))
                .ToListAsync(cancellationToken);

            if (products.Count == 0) return;

            foreach (var account in accounts)
            {
                try
                {
                    var client = ResolveClient(account);
                    var result = inventoryOnly
                        ? await client.SyncInventoryAsync(account, products, cancellationToken)
                        : await client.SyncProductsAsync(account, products, cancellationToken);

                    await RecordLogAsync(
                        account,
                        inventoryOnly ? "AutoSyncStock" : "AutoSyncProduct",
                        result,
                        cancellationToken);
                }
                catch (Exception ex)
                {
                    logger.LogWarning(ex, "Otomatik pazaryeri senkronizasyonu başarısız: {AccountName} ({Provider})",
                        account.Name, account.Provider);

                    await RecordLogAsync(
                        account,
                        inventoryOnly ? "AutoSyncStock" : "AutoSyncProduct",
                        new MarketplaceOperationResult
                        {
                            Success = false,
                            Message = $"Otomatik senkronizasyon hatası: {ex.Message}"
                        },
                        cancellationToken);
                }
            }
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Otomatik pazaryeri senkronizasyonu çalıştırılamadı.");
        }
    }

    private async Task<MarketplaceOperationResult> RunSyncAsync(
        string accountId,
        IReadOnlyList<string>? productIds,
        bool inventoryOnly,
        string action,
        CancellationToken cancellationToken)
    {
        var account = await context.MarketplaceAccounts
            .FirstOrDefaultAsync(a => a.Id == accountId, cancellationToken);

        if (account is null)
        {
            return new MarketplaceOperationResult
            {
                Success = false,
                Message = "Pazaryeri hesabı bulunamadı."
            };
        }

        var query = context.Products.Where(p => !p.IsDeleted && p.IsActive);
        if (productIds is { Count: > 0 })
        {
            query = query.Where(p => productIds.Contains(p.Id));
        }

        var products = await query.OrderBy(p => p.Name).ToListAsync(cancellationToken);
        var client = ResolveClient(account);

        MarketplaceOperationResult result;
        try
        {
            result = inventoryOnly
                ? await client.SyncInventoryAsync(account, products, cancellationToken)
                : await client.SyncProductsAsync(account, products, cancellationToken);
        }
        catch (Exception ex)
        {
            result = new MarketplaceOperationResult
            {
                Success = false,
                ItemsProcessed = 0,
                Message = $"Senkronizasyon hatası: {ex.Message}"
            };
        }

        await RecordLogAsync(account, action, result, cancellationToken);
        return result;
    }

    private IMarketplaceClient ResolveClient(MarketplaceAccount account)
    {
        var client = clients.FirstOrDefault(c => c.Provider == account.Provider);
        if (client is null)
            throw new InvalidOperationException($"Desteklenmeyen pazaryeri: {account.Provider}");
        return client;
    }

    private async Task RecordLogAsync(
        MarketplaceAccount account,
        string action,
        MarketplaceOperationResult result,
        CancellationToken cancellationToken)
    {
        var now = DateTimeOffset.UtcNow;
        account.LastSyncAt = now;
        account.LastSyncStatus = result.Success ? "Success" : "Failed";
        account.LastSyncMessage = MarketplaceRules.Truncate(result.Message, 1000);

        context.MarketplaceSyncLogs.Add(new MarketplaceSyncLog
        {
            Id = Guid.NewGuid().ToString(),
            MarketplaceAccountId = account.Id,
            Provider = account.Provider,
            Action = action,
            Success = result.Success,
            ItemsProcessed = result.ItemsProcessed,
            BatchRequestId = result.BatchRequestId,
            Message = MarketplaceRules.Truncate(result.Message, 1000),
            ResponseSnippet = MarketplaceRules.Truncate(result.ResponseSnippet, 2000),
            CreatedAt = now
        });

        await context.SaveChangesAsync(cancellationToken);
    }
}
