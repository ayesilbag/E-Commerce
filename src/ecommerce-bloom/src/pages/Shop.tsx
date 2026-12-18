import { useSearchParams } from "react-router-dom";
import PageLayout from "@/components/layout/PageLayout";
import ShopProductListingSection from "@/components/ShopProductListingSection";
import { useShopProductListing } from "@/hooks/useShopProductListing";
import { useAppPagesUi } from "@/hooks/useAppPagesUi";

const Shop = () => {
  const shop = useAppPagesUi()?.shop;
  const [searchParams] = useSearchParams();

  const initialSearch = searchParams.get("search") || "";
  const urlSort = searchParams.get("sort") || "";

  const listing = useShopProductListing({
    shop,
    initialSearch,
    initialSort: urlSort || undefined,
  });

  return (
    <PageLayout>
      <section className="page-section">
        <div className="container-custom">
          <ShopProductListingSection shop={shop} listing={listing} />
        </div>
      </section>
    </PageLayout>
  );
};

export default Shop;
