using ECommerce.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace ECommerce.WebServer.Infrastructure;

internal static class ProductQueryHelper
{
    public static IQueryable<Product> ActiveProducts(IQueryable<Product> query) =>
        query.Where(x => !x.IsDeleted && x.IsActive);

    public static IQueryable<Product> ApplyFilters(
        IQueryable<Product> query,
        string? search = null,
        string? category = null,
        decimal? minPrice = null,
        decimal? maxPrice = null,
        int? minRating = null,
        string? color = null,
        string? size = null,
        string? tag = null,
        string? fit = null,
        string? material = null,
        string? season = null)
    {
        if (!string.IsNullOrWhiteSpace(search))
        {
            query = query.Where(x =>
                x.Name.Contains(search) ||
                (x.Description != null && x.Description.Contains(search)));
        }

        if (!string.IsNullOrWhiteSpace(category))
        {
            query = query.Where(x => x.Category == category);
        }

        if (minPrice.HasValue)
        {
            query = query.Where(x => x.Price >= minPrice.Value);
        }

        if (maxPrice.HasValue)
        {
            query = query.Where(x => x.Price <= maxPrice.Value);
        }

        if (minRating.HasValue)
        {
            query = query.Where(x => x.Rating >= minRating.Value);
        }

        if (!string.IsNullOrWhiteSpace(color))
        {
            query = query.Where(x => x.Variants.Any(v => v.Color == color));
        }

        if (!string.IsNullOrWhiteSpace(size))
        {
            query = query.Where(x => x.Variants.Any(v => v.Size == size));
        }

        if (!string.IsNullOrWhiteSpace(tag))
        {
            query = query.Where(x => x.Tags.Contains(tag));
        }

        if (!string.IsNullOrWhiteSpace(fit))
        {
            query = query.Where(x => x.Variants.Any(v => v.Fit == fit));
        }

        if (!string.IsNullOrWhiteSpace(material))
        {
            query = query.Where(x => x.Variants.Any(v => v.Material == material));
        }

        if (!string.IsNullOrWhiteSpace(season))
        {
            query = query.Where(x => x.Variants.Any(v => v.Season == season));
        }

        return query;
    }

    public static IQueryable<Product> ApplySort(IQueryable<Product> query, string? sort) =>
        sort switch
        {
            "price-low" or "price_asc" => query.OrderBy(x => x.Price),
            "price-high" or "price_desc" => query.OrderByDescending(x => x.Price),
            "newest" => query.OrderByDescending(x => x.Created),
            "rating" => query.OrderByDescending(x => x.Rating),
            "discounted" => query
                .Where(x => x.OriginalPrice != null && x.OriginalPrice > x.Price)
                .OrderByDescending(x => x.OriginalPrice - x.Price),
            "featured" => query
                .OrderByDescending(x => x.IsFeatured)
                .ThenByDescending(x => x.Created),
            _ => query
                .OrderByDescending(x => x.IsFeatured)
                .ThenByDescending(x => x.Created),
        };

    public static async Task<List<Product>> FetchPageAsync(
        IQueryable<Product> baseQuery,
        string? sort,
        int page,
        int limit,
        CancellationToken cancellationToken)
    {
        var query = ApplySort(ActiveProducts(baseQuery), sort);

        return await query
            .Skip((page - 1) * limit)
            .Take(limit)
            .ToListAsync(cancellationToken);
    }
}
