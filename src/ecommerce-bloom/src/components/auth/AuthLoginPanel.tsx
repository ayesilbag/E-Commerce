import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { uiLabel, useAppPagesUi } from "@/hooks/useAppPagesUi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Mail, Eye, EyeOff } from "lucide-react";
import {
  clearRememberedEmail,
  getRememberedEmail,
  migrateLegacyRememberEmail,
  setRememberedEmail,
} from "@/lib/cookies";

export interface AuthLoginPanelProps {
  onLoginSuccess?: () => void;
  onForgotPassword?: () => void;
  onRegister?: () => void;
  showHeader?: boolean;
  showRegisterFooter?: boolean;
  rememberCheckboxId?: string;
}

const AuthLoginPanel = ({
  onLoginSuccess,
  onForgotPassword,
  onRegister,
  showHeader = true,
  showRegisterFooter = true,
  rememberCheckboxId = "remember",
}: AuthLoginPanelProps) => {
  const auth = useAppPagesUi()?.auth;
  const navigate = useNavigate();
  const { login, isLoading: authLoading } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => !!getRememberedEmail());
  const [formData, setFormData] = useState({
    email: getRememberedEmail(),
    password: "",
  });

  useEffect(() => {
    migrateLegacyRememberEmail();
    const remembered = getRememberedEmail();
    if (remembered) {
      setFormData((prev) => ({ ...prev, email: remembered }));
      setRememberMe(true);
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await login(formData.email, formData.password, rememberMe);

      if (rememberMe) {
        setRememberedEmail(formData.email);
      } else {
        clearRememberedEmail();
      }

      onLoginSuccess?.();
    } catch (error) {
      const errorTitle = uiLabel(auth?.loginErrorTitle) || "Giriş başarısız";
      const errorMessage =
        error instanceof Error
          ? error.message
          : uiLabel(auth?.loginErrorFallback) || "Giriş sırasında bir hata oluştu.";
      toast.error(errorTitle, { description: errorMessage });
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = () => {
    if (onForgotPassword) {
      onForgotPassword();
    } else {
      navigate("/forgot-password");
    }
  };

  const handleRegister = () => {
    if (onRegister) {
      onRegister();
    } else {
      navigate("/register");
    }
  };

  const loginButtonLabel = isLoading
    ? uiLabel(auth?.loginSubmittingLabel)
    : uiLabel(auth?.loginButtonLabel);

  return (
    <>
      {showHeader && (uiLabel(auth?.loginTitle) || uiLabel(auth?.loginSubtitle)) && (
        <div className="text-center mb-6 sm:mb-8">
          {uiLabel(auth?.loginTitle) && (
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground mb-1.5">{auth!.loginTitle}</h1>
          )}
          {uiLabel(auth?.loginSubtitle) && (
            <p className="text-sm text-muted-foreground">{auth!.loginSubtitle}</p>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3 xs:space-y-4 md:space-y-5">
        {(uiLabel(auth?.emailLabel) || uiLabel(auth?.emailPlaceholder)) && (
          <div className="space-y-1 xs:space-y-2 md:space-y-2">
            {uiLabel(auth?.emailLabel) && (
              <label className="text-xs xs:text-sm font-medium text-foreground">
                {auth!.emailLabel}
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
                className="pr-10 text-sm h-9"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                <Mail size={14} className="xs:size-[16px] md:size-[18px]" />
              </div>
            </div>
          </div>
        )}

        {(uiLabel(auth?.passwordLabel) ||
          uiLabel(auth?.passwordPlaceholder) ||
          uiLabel(auth?.forgotPasswordLink)) && (
          <div className="space-y-1 xs:space-y-2 md:space-y-2">
            <div className="flex items-center justify-between">
              {uiLabel(auth?.passwordLabel) && (
                <label className="text-xs xs:text-sm font-medium text-foreground">
                  {auth!.passwordLabel}
                </label>
              )}
              {uiLabel(auth?.forgotPasswordLink) && (
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-xs xs:text-sm text-primary hover:underline"
                >
                  {auth!.forgotPasswordLink}
                </button>
              )}
            </div>
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete="current-password"
                placeholder={uiLabel(auth?.passwordPlaceholder)}
                value={formData.password}
                onChange={handleChange}
                required
                className="pr-10 text-sm h-9"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-muted-foreground"
              >
                {showPassword ? (
                  <EyeOff size={14} className="xs:size-[16px] md:size-[18px]" />
                ) : (
                  <Eye size={14} className="xs:size-[16px] md:size-[18px]" />
                )}
              </button>
            </div>
          </div>
        )}

        {uiLabel(auth?.rememberMeLabel) && (
          <div className="flex items-center gap-2">
            <Checkbox
              id={rememberCheckboxId}
              checked={rememberMe}
              onCheckedChange={(v) => setRememberMe(v === true)}
              className="w-4 h-4"
            />
            <label
              htmlFor={rememberCheckboxId}
              className="text-xs xs:text-sm text-muted-foreground cursor-pointer select-none"
            >
              {auth!.rememberMeLabel}
            </label>
          </div>
        )}

        {loginButtonLabel && (
          <Button
            type="submit"
            className="w-full bg-primary text-primary-foreground hover:opacity-90 font-medium h-9 text-sm"
            disabled={isLoading || authLoading}
          >
            {loginButtonLabel}
          </Button>
        )}
      </form>

      {showRegisterFooter &&
        (uiLabel(auth?.loginNoAccountText) || uiLabel(auth?.loginRegisterLink)) && (
          <div className="text-center mt-6">
            <p className="text-sm text-muted-foreground">
              {uiLabel(auth?.loginNoAccountText) && <>{auth!.loginNoAccountText}{" "}</>}
              {uiLabel(auth?.loginRegisterLink) && (
                <button
                  type="button"
                  onClick={handleRegister}
                  className="text-primary font-semibold hover:underline"
                >
                  {auth!.loginRegisterLink}
                </button>
              )}
            </p>
          </div>
        )}
    </>
  );
};

export default AuthLoginPanel;
