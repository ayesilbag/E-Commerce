namespace ECommerce.Application.Orders;

public static class GuestOrderRules
{
    public const string UserIdPrefix = "guest-";

    public static bool IsGuestUserId(string? userId) =>
        !string.IsNullOrEmpty(userId) &&
        userId.StartsWith(UserIdPrefix, StringComparison.Ordinal);

    public static string CreateGuestUserId(string orderId) => $"{UserIdPrefix}{orderId}";
}
