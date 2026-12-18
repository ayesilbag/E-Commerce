import PageLayout from "@/components/layout/PageLayout";
import HeroBanner from "@/components/HeroBanner";
import TrustBar from "@/components/TrustBar";
import Categories from "@/components/Categories";
import ProductRow from "@/components/ProductRow";
import CampaignBanner from "@/components/CampaignBanner";
import HowItWorksSection from "@/components/HowItWorksSection";
import RecentlyViewedSection from "@/components/RecentlyViewedSection";
import NewsletterSection from "@/components/NewsletterSection";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { useHomeProductRows } from "@/hooks/useHomeProductRows";

const Index = () => {
  const { storefrontContent } = useSiteSettings();
  const { data: productRows = [], isLoading } = useHomeProductRows();
  const banners = storefrontContent?.campaignBanners ?? [];
  const showCampaignAfterFirstRow = banners.length > 0 && productRows.length > 0;

  return (
    <PageLayout>
      <HeroBanner />
      <Categories />
      <TrustBar />

      {productRows.map((row, index) => (
        <div key={`${row.title}-${index}`}>
          <ProductRow
            title={row.title}
            subtitle={row.subtitle ?? undefined}
            viewAllHref={row.viewAllHref}
            products={row.products}
            isLoading={isLoading}
          />
          {showCampaignAfterFirstRow && index === 0 && <CampaignBanner />}
        </div>
      ))}

      {productRows.length === 0 && banners.length > 0 && <CampaignBanner />}

      <HowItWorksSection />
      <RecentlyViewedSection />
      <NewsletterSection />
    </PageLayout>
  );
};

export default Index;
