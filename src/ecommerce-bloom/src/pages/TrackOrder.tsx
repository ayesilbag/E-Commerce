import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PageLayout from "@/components/layout/PageLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PackageSearch } from "lucide-react";
import { trackOrder } from "@/services/orders.service";
import { saveGuestOrderAccess } from "@/lib/guest-checkout";
import { toast } from "sonner";
import { uiLabel, useAppPagesUi } from "@/hooks/useAppPagesUi";

const TrackOrder = () => {
  const navigate = useNavigate();
  const track = useAppPagesUi()?.trackOrder;
  const global = useAppPagesUi()?.global;
  const [isLoading, setIsLoading] = useState(false);
  const [form, setForm] = useState({ orderNumber: "", email: "" });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.orderNumber.trim() || !form.email.trim()) return;

    setIsLoading(true);
    try {
      const order = await trackOrder(form.orderNumber.trim(), form.email.trim());
      saveGuestOrderAccess(order.id, order.orderNumber || form.orderNumber.trim(), form.email.trim());
      navigate(`/order/${order.id}`, { replace: true });
    } catch (error) {
      const description =
        error instanceof Error
          ? error.message
          : uiLabel(track?.errorNotFound) ?? undefined;
      const title = uiLabel(global?.errorTitle);
      if (title || description) {
        toast.error(title ?? "", { description });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const submitLabel = isLoading
    ? uiLabel(track?.submittingLabel)
    : uiLabel(track?.submitButton);

  return (
    <PageLayout variant="auth">
      <div className="content-form">
        <div className="bg-muted rounded-2xl p-6 sm:p-8 shadow-sm border border-border">
            <div className="flex justify-center mb-4">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <PackageSearch className="h-6 w-6 text-primary" />
              </div>
            </div>
            {uiLabel(track?.pageTitle) && (
              <h1 className="text-center text-lg font-semibold text-foreground mb-1">
                {track!.pageTitle}
              </h1>
            )}
            {uiLabel(track?.pageSubtitle) && (
              <p className="text-center text-sm text-muted-foreground mb-6">
                {track!.pageSubtitle}
              </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {(uiLabel(track?.orderNumberLabel) || uiLabel(track?.orderNumberPlaceholder)) && (
                <div>
                  {uiLabel(track?.orderNumberLabel) && (
                    <Label htmlFor="orderNumber" className="text-sm">
                      {track!.orderNumberLabel}
                    </Label>
                  )}
                  <Input
                    id="orderNumber"
                    name="orderNumber"
                    value={form.orderNumber}
                    onChange={handleChange}
                    placeholder={uiLabel(track?.orderNumberPlaceholder) ?? ""}
                    className="mt-1 h-11 rounded-lg"
                    autoComplete="off"
                    required
                  />
                </div>
              )}

              {(uiLabel(track?.emailLabel) || uiLabel(track?.emailPlaceholder)) && (
                <div>
                  {uiLabel(track?.emailLabel) && (
                    <Label htmlFor="email" className="text-sm">
                      {track!.emailLabel}
                    </Label>
                  )}
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder={uiLabel(track?.emailPlaceholder) ?? ""}
                    className="mt-1 h-11 rounded-lg"
                    autoComplete="email"
                    required
                  />
                </div>
              )}

              {submitLabel && (
                <Button
                  type="submit"
                  className="w-full h-11 bg-primary hover:bg-primary/90"
                  disabled={isLoading}
                >
                  {submitLabel}
                </Button>
              )}
            </form>

            {uiLabel(track?.helpNote) && (
              <p className="mt-4 text-xs text-center text-muted-foreground leading-relaxed">
                {track!.helpNote}
              </p>
            )}

            {(uiLabel(track?.loginPrompt) || uiLabel(track?.loginLink)) && (
              <p className="mt-4 text-center text-sm text-muted-foreground">
                {uiLabel(track?.loginPrompt) && <span>{track!.loginPrompt} </span>}
                {uiLabel(track?.loginLink) && (
                  <Link to="/login" className="text-primary font-medium hover:underline">
                    {track!.loginLink}
                  </Link>
                )}
              </p>
            )}
          </div>
        </div>
    </PageLayout>
  );
};

export default TrackOrder;
