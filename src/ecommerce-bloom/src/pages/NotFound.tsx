import { Link, useLocation } from "react-router-dom";
import PageLayout from "@/components/layout/PageLayout";
import { Button } from "@/components/ui/button";
import { Home, Search, ArrowLeft } from "lucide-react";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";

const NotFound = () => {
  const location = useLocation();
  const { storefrontContent } = useSiteSettings();
  const page = storefrontContent?.notFound;

  if (!page?.title) {
    return <PageLayout />;
  }

  return (
    <PageLayout variant="auth">
      <div className="content-form text-center">
        <h1 className="text-6xl font-bold text-primary mb-2">{page.title}</h1>
        {page.subtitle && (
          <p className="text-muted-foreground mb-6">{page.subtitle}</p>
        )}
        {page.description && (
          <p className="text-sm text-muted-foreground mb-8">
            {page.description.replace("{path}", location.pathname)}
          </p>
        )}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          {page.homeButton && (
            <Button asChild className="rounded-xl">
              <Link to="/">
                <Home className="w-4 h-4 mr-2" />
                {page.homeButton}
              </Link>
            </Button>
          )}
          {page.shopButton && (
            <Button asChild variant="outline" className="rounded-xl">
              <Link to="/shop">
                <Search className="w-4 h-4 mr-2" />
                {page.shopButton}
              </Link>
            </Button>
          )}
          {page.backButton && (
            <Button variant="ghost" className="rounded-xl" onClick={() => window.history.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              {page.backButton}
            </Button>
          )}
        </div>
      </div>
    </PageLayout>
  );
};

export default NotFound;
