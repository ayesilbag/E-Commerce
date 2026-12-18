import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import PageLayout from "@/components/layout/PageLayout";
import { uiLabel, uiLabelOr, useAppPagesUi } from "@/hooks/useAppPagesUi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Mail, Eye, EyeOff } from "lucide-react";
import { register as apiRegister } from "@/services/auth.service";
import ConsentCheckboxLine from "@/components/ConsentCheckboxLine";
import LegalContentModal from "@/components/LegalContentModal";
import TurnstileWidget from "@/components/TurnstileWidget";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { getLegalPage, UI_CODE } from "@/services/site-settings.service";
import { resolveLegalPageContent } from "@/lib/legal-page-utils";

const KVKK_SLUG = "kisisel-verilerin-korunmasi" as const;

const Register = () => {
  const auth = useAppPagesUi()?.auth;
  const navigate = useNavigate();
  const settings = useSiteSettings();
  const compliance = settings.paymentCompliance;

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [marketingAccepted, setMarketingAccepted] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [kvkkModalOpen, setKvkkModalOpen] = useState(false);
  const [marketingModalOpen, setMarketingModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const kvkkFallback = resolveLegalPageContent(KVKK_SLUG, compliance, compliance?.legalPages);
  const { data: kvkkApiData } = useQuery({
    queryKey: ["legal-page", UI_CODE, KVKK_SLUG],
    queryFn: () => getLegalPage(KVKK_SLUG),
    staleTime: 10 * 60 * 1000,
    enabled: kvkkModalOpen && Boolean(UI_CODE),
  });

  const kvkkModalTitle =
    kvkkApiData?.title?.trim() ||
    kvkkFallback.title ||
    uiLabel(auth?.registerKvkkLinkLabel) ||
    "Kişisel Verilerin Korunması";
  const kvkkModalContent = kvkkApiData?.content?.trim() || kvkkFallback.content;

  const marketingModalTitle =
    compliance?.notificationConsentTitle?.trim() || "Bildirim İzni";
  const marketingModalContent = compliance?.notificationConsentContent?.trim() || null;

  const requiresKvkk = true;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const showValidationError = (message?: string) => {
    const title = uiLabel(auth?.registerValidationErrorTitle);
    if (title && message) {
      toast.error(title, { description: message });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const requiredFields = [
      formData.firstName,
      formData.lastName,
      formData.email,
      formData.password,
      formData.confirmPassword,
    ];

    if (requiredFields.some((value) => !value.trim())) {
      showValidationError(uiLabel(auth?.registerEmptyFieldsMessage));
      setIsLoading(false);
      return;
    }

    if (requiresKvkk && !kvkkAccepted) {
      showValidationError(uiLabel(auth?.registerKvkkRequiredMessage));
      setIsLoading(false);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      showValidationError(uiLabel(auth?.registerPasswordMismatchMessage));
      setIsLoading(false);
      return;
    }

    if (formData.password.length < 6) {
      showValidationError(uiLabel(auth?.registerPasswordMinMessage));
      setIsLoading(false);
      return;
    }

    try {
      await apiRegister({
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        kvkkAccepted,
        marketingConsent: marketingAccepted,
        turnstileToken,
      });

      const successTitle = uiLabel(auth?.registerSuccessTitle);
      if (successTitle) {
        toast.success(successTitle, {
          description: uiLabel(auth?.registerSuccessDescription),
        });
      }

      navigate("/login");
    } catch (error) {
      const errorTitle = uiLabel(auth?.registerErrorTitle) || "Kayıt başarısız";
      const errorMessage =
        error instanceof Error ? error.message : uiLabel(auth?.registerErrorFallback) || "Kayıt sırasında bir hata oluştu.";
      toast.error(errorTitle, { description: errorMessage });
    } finally {
      setIsLoading(false);
    }
  };

  const registerButtonLabel = isLoading
    ? uiLabel(auth?.registerSubmittingLabel)
    : uiLabel(auth?.registerButtonLabel);

  const requiredMark = <span className="text-destructive ml-0.5">*</span>;

  return (
    <PageLayout variant="auth">
      <div className="content-form">
        <div className="bg-card rounded-3xl p-6 sm:p-8 shadow-xl border border-border/80">
          {(uiLabel(auth?.registerTitle) || uiLabel(auth?.registerSubtitle)) && (
            <div className="text-center mb-6 sm:mb-8">
              {uiLabel(auth?.registerTitle) && (
                <h1 className="text-2xl font-extrabold tracking-tight text-foreground mb-1.5">{auth!.registerTitle}</h1>
              )}
              {uiLabel(auth?.registerSubtitle) && (
                <p className="text-sm text-muted-foreground">{auth!.registerSubtitle}</p>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  {uiLabelOr(auth?.registerFirstNameLabel, "Ad")}
                  {requiredMark}
                </label>
                <Input
                  type="text"
                  name="firstName"
                  autoComplete="given-name"
                  value={formData.firstName}
                  onChange={handleChange}
                  required
                  className="h-10 text-sm bg-background"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  {uiLabelOr(auth?.registerLastNameLabel, "Soyad")}
                  {requiredMark}
                </label>
                <Input
                  type="text"
                  name="lastName"
                  autoComplete="family-name"
                  value={formData.lastName}
                  onChange={handleChange}
                  required
                  className="h-10 text-sm bg-background"
                />
              </div>
            </div>

            {(uiLabel(auth?.emailLabel) || uiLabel(auth?.emailPlaceholder)) && (
              <div className="space-y-1.5">
                {uiLabel(auth?.emailLabel) && (
                  <label className="text-xs font-medium text-foreground">
                    {auth!.emailLabel}
                    {requiredMark}
                  </label>
                )}
                <div className="relative">
                  <Input
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder={uiLabel(auth?.emailPlaceholder)}
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className="pr-10 text-sm h-10 bg-background"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    <Mail size={16} />
                  </div>
                </div>
              </div>
            )}

            {(uiLabel(auth?.passwordLabel) || uiLabel(auth?.passwordPlaceholder)) && (
              <div className="space-y-1.5">
                {uiLabel(auth?.passwordLabel) && (
                  <label className="text-xs font-medium text-foreground">
                    {auth!.passwordLabel}
                    {requiredMark}
                  </label>
                )}
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    autoComplete="new-password"
                    placeholder={uiLabel(auth?.passwordPlaceholder)}
                    value={formData.password}
                    onChange={handleChange}
                    required
                    className="pr-10 text-sm h-10 bg-background"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <p className="text-[11px] text-muted-foreground leading-snug">
                  En az 6 karakter; 1 büyük harf, 1 küçük harf, 1 rakam ve 1 özel karakter (örn. <span className="font-mono">!</span>, <span className="font-mono">.</span>, <span className="font-mono">@</span>) içermelidir.
                </p>
              </div>
            )}

            {uiLabelOr(auth?.registerPasswordConfirmLabel, "Şifre Tekrarı") && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  {uiLabelOr(auth?.registerPasswordConfirmLabel, "Şifre Tekrarı")}
                  {requiredMark}
                </label>
                <div className="relative">
                  <Input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    autoComplete="new-password"
                    placeholder={uiLabel(auth?.registerPasswordConfirmPlaceholder)}
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                    className="pr-10 text-sm h-10 bg-background"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-3 pt-1">
              <ConsentCheckboxLine
                id="kvkk"
                checked={kvkkAccepted}
                onCheckedChange={setKvkkAccepted}
                linkLabel={uiLabelOr(auth?.registerKvkkLinkLabel, "Kişisel Verilerin Korunması")}
                suffix={uiLabelOr(auth?.registerKvkkConsentSuffix, "metnini okudum ve kabul ediyorum.")}
                onLinkClick={() => setKvkkModalOpen(true)}
                required
              />

              <ConsentCheckboxLine
                id="marketing"
                checked={marketingAccepted}
                onCheckedChange={setMarketingAccepted}
                prefix={uiLabelOr(auth?.registerMarketingConsentPrefix, "Kampanyalardan haberdar olmak için")}
                linkLabel={uiLabelOr(auth?.registerMarketingLinkLabel, "elektronik ileti")}
                suffix={uiLabelOr(auth?.registerMarketingConsentSuffix, "almak istiyorum.")}
                onLinkClick={() => setMarketingModalOpen(true)}
              />
            </div>

            <TurnstileWidget onVerify={setTurnstileToken} className="flex justify-center" />

            {registerButtonLabel && (
              <Button
                type="submit"
                className="w-full bg-primary text-primary-foreground hover:opacity-90 font-semibold h-11 text-sm rounded-lg"
                disabled={isLoading || (requiresKvkk && !kvkkAccepted)}
              >
                {registerButtonLabel}
              </Button>
            )}
          </form>

          {(uiLabel(auth?.registerHasAccountText) || uiLabel(auth?.registerLoginLink)) && (
            <div className="text-center mt-5">
              <p className="text-xs text-muted-foreground">
                {uiLabel(auth?.registerHasAccountText) && <>{auth!.registerHasAccountText}{" "}</>}
                {uiLabel(auth?.registerLoginLink) && (
                  <button
                    type="button"
                    onClick={() => navigate("/login")}
                    className="text-primary font-semibold hover:underline"
                  >
                    {auth!.registerLoginLink}
                  </button>
                )}
              </p>
            </div>
          )}
        </div>
      </div>

      <LegalContentModal
        open={kvkkModalOpen}
        onOpenChange={setKvkkModalOpen}
        title={kvkkModalTitle}
        html={kvkkModalContent}
      />

      <LegalContentModal
        open={marketingModalOpen}
        onOpenChange={setMarketingModalOpen}
        title={marketingModalTitle}
        html={marketingModalContent}
      />
    </PageLayout>
  );
};

export default Register;
