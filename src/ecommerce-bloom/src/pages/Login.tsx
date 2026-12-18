import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import PageLayout from "@/components/layout/PageLayout";
import AuthLoginPanel from "@/components/auth/AuthLoginPanel";

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      const state = location.state as { from?: string; guestAddressId?: string } | null;
      const from = state?.from || "/account";
      navigate(from, {
        replace: true,
        state: state?.guestAddressId ? { guestAddressId: state.guestAddressId } : undefined,
      });
    }
  }, [isAuthenticated, navigate, location.state]);

  return (
    <PageLayout variant="auth">
      <div className="content-form">
        <div className="bg-muted rounded-2xl p-6 sm:p-8 shadow-sm border border-border">
          <AuthLoginPanel />
        </div>
      </div>
    </PageLayout>
  );
};

export default Login;
