import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Building2,
  Copy,
  CheckCheck,
  Shield,
  Loader2,
  ExternalLink,
  Truck,
  CreditCard,
  ArrowLeft,
  Lock,
} from "lucide-react";
import PageLayout from "@/components/layout/PageLayout";
import PaymentComplianceLogos from "@/components/PaymentComplianceLogos";
import CheckoutLegalConsent from "@/components/CheckoutLegalConsent";
import CheckoutStepTabs from "@/components/checkout/CheckoutStepTabs";
import CheckoutOrderSummary from "@/components/checkout/CheckoutOrderSummary";
import CheckoutMobileBar from "@/components/checkout/CheckoutMobileBar";
import CheckoutPaymentKvkkNotice from "@/components/checkout/CheckoutPaymentKvkkNotice";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { getImageUrl } from "@/lib/product-utils";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { createOrder, type CreateOrderRequest } from "@/services/orders.service";
import { getShippingMethods, type ShippingMethod } from "@/services/shipping.service";
import {
  getBankAccounts,
  getPaymentOptions,
  getIyzicoClients,
  initializeIyzicoPayment,
  redirectToIyzicoPayment,
  type BankAccount,
} from "@/services/payments.service";
import type { IyzicoClient } from "@/types/iyzico";
import { toast } from "sonner";
import { uiLabel, uiLabelOr, useAppPagesUi } from "@/hooks/useAppPagesUi";
import { getGuestAddress, saveGuestOrderAccess } from "@/lib/guest-checkout";

type PaymentMethod = "iyzico" | "havale";

const PENDING_ORDER_KEY = "bizdenalbizdensat_pending_iyzico_order";

const OrderPayment = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { cartTotal, cartItems, refreshCart, clearCart } = useCart();
  const { isAuthenticated } = useAuth();
  const siteSettings = useSiteSettings();
  const checkout = useAppPagesUi()?.checkout;
  const global = useAppPagesUi()?.global;
  const iyzicoLogoUrl = siteSettings.paymentCompliance?.iyzicoPayLogoUrl;

  const selectedAddressId = location.state?.selectedAddressId ?? null;
  const guestAddressId = location.state?.guestAddressId ?? null;
  const guestAddress = guestAddressId ? getGuestAddress(guestAddressId) : undefined;
  const effectiveAddressId = isAuthenticated ? selectedAddressId : guestAddressId;

  const [cargoOptions, setCargoOptions] = useState<ShippingMethod[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [iyzicoClients, setIyzicoClients] = useState<IyzicoClient[]>([]);
  const [bankTransferEnabled, setBankTransferEnabled] = useState(true);
  const [selectedIyzicoClient, setSelectedIyzicoClient] = useState<string>("");
  const [loadingCargo, setLoadingCargo] = useState(true);
  const [loadingBanks, setLoadingBanks] = useState(true);
  const [loadingPaymentMeta, setLoadingPaymentMeta] = useState(true);

  const [selectedCargo, setSelectedCargo] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("iyzico");
  const [contractsAccepted, setContractsAccepted] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [copiedIban, setCopiedIban] = useState<string | null>(null);
  const [havaleInstructions, setHavaleInstructions] = useState<{
    orderNumber: string;
    message: string;
    accounts: BankAccount[];
  } | null>(null);

  useEffect(() => {
    if (!effectiveAddressId) {
      const description = uiLabel(checkout?.selectAddressError);
      if (description) {
        toast.error(uiLabel(global?.errorTitle) ?? "", { description });
      }
      navigate("/order");
      return;
    }
    if (!isAuthenticated && !guestAddress) {
      navigate("/order");
    }
  }, [
    isAuthenticated,
    selectedAddressId,
    effectiveAddressId,
    guestAddress,
    navigate,
    checkout?.selectAddressError,
    global?.errorTitle,
  ]);

  useEffect(() => {
    getShippingMethods()
      .then((methods) => {
        setCargoOptions(methods);
        if (methods.length > 0) {
          setSelectedCargo(methods[0].id ?? methods[0].name);
        }
      })
      .catch(() => {
        const msg = uiLabel(checkout?.shippingLoadError);
        if (msg) toast.error(msg);
      })
      .finally(() => setLoadingCargo(false));
  }, [checkout?.shippingLoadError]);

  useEffect(() => {
    getBankAccounts()
      .then((res) => {
        const accounts = res.data || [];
        setBankAccounts(accounts);
      })
      .catch(() => {
        const msg = uiLabel(checkout?.bankAccountsLoadError);
        if (msg) toast.error(msg);
      })
      .finally(() => setLoadingBanks(false));
  }, [checkout?.bankAccountsLoadError]);

  useEffect(() => {
    Promise.all([
      getPaymentOptions().catch(() => ({ iyzico: [], bankTransfer: true })),
      getIyzicoClients().catch(() => [] as IyzicoClient[]),
    ])
      .then(([options, clientsFromApi]) => {
        setBankTransferEnabled(options.bankTransfer ?? true);
        if (!options.bankTransfer && paymentMethod === "havale") {
          setPaymentMethod("iyzico");
        }

        const clients: IyzicoClient[] =
          clientsFromApi.length > 0
            ? clientsFromApi
            : (options.iyzico ?? []).map((o) => ({
                code: o.code,
                name: o.name,
                isSandbox: o.isSandbox,
                currency: "TRY",
              }));

        setIyzicoClients(clients);
        if (clients.length === 1) {
          setSelectedIyzicoClient(clients[0].code);
        } else if (clients.length > 1) {
          const def = options.iyzico?.find((o) => o.isDefault)?.code ?? clients[0].code;
          setSelectedIyzicoClient(def);
        }
      })
      .catch(() => {
        const msg = uiLabel(checkout?.paymentOptionsLoadError);
        if (msg) toast.error(msg);
      })
      .finally(() => setLoadingPaymentMeta(false));
  }, [checkout?.paymentOptionsLoadError, paymentMethod]);

  const shippingCost =
    cargoOptions.find((c) => (c.id ?? c.name) === selectedCargo)?.cost ?? 0;
  const totalAmount = cartTotal + shippingCost;

  const handleCopyIban = (iban: string, bankId: string) => {
    navigator.clipboard.writeText(iban.replace(/\s/g, ""));
    setCopiedIban(bankId);
    setTimeout(() => setCopiedIban(null), 2000);
  };

  const buildShippingMethod = () => {
    const cargoOption = cargoOptions.find((c) => (c.id ?? c.name) === selectedCargo);
    return {
      id: cargoOption?.id,
      name: cargoOption?.name ?? "Standard",
      cost: cargoOption?.cost ?? shippingCost,
      estimatedDays: cargoOption?.estimatedDays ?? 3,
      provider: cargoOption?.provider ?? cargoOption?.name ?? "Shipping",
    };
  };

  const buildCreateOrderPayload = (
    paymentType: CreateOrderRequest["paymentMethod"]["type"]
  ): CreateOrderRequest => {
    const base = {
      shippingMethod: buildShippingMethod(),
      paymentMethod: { type: paymentType },
      notes: null as string | null,
    };

    if (isAuthenticated) {
      return {
        ...base,
        shippingAddressId: effectiveAddressId!,
      };
    }

    if (!guestAddress?.email?.trim()) {
      throw new Error("Misafir sipariş için e-posta adresi gereklidir");
    }

    return {
      ...base,
      shippingAddress: {
        fullName: guestAddress.fullName,
        email: guestAddress.email.trim(),
        phone: guestAddress.phone,
        address: guestAddress.address,
        city: guestAddress.city,
        district: guestAddress.district,
        postalCode: guestAddress.postalCode,
        country: guestAddress.country,
      },
      items: cartItems.map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
      })),
    };
  };

  const handleIyzicoPay = async () => {
    if (!effectiveAddressId || (!isAuthenticated && !guestAddress)) {
      const description = uiLabel(checkout?.selectAddressError);
      if (description) toast.error(uiLabel(global?.errorTitle) ?? "", { description });
      navigate("/order");
      return;
    }

    const orderResponse = await createOrder(buildCreateOrderPayload("iyzico"));

    const order = orderResponse.data?.order;
    if (!order?.id) {
      throw new Error(
        orderResponse.message || uiLabel(checkout?.orderCreateErrorFallback) || "Order create failed"
      );
    }

    sessionStorage.setItem(PENDING_ORDER_KEY, order.id);

    const guestEmail = !isAuthenticated ? guestAddress?.email?.trim() : undefined;
    if (!isAuthenticated && guestEmail) {
      saveGuestOrderAccess(order.id, order.orderNumber, guestEmail);
    }

    const paymentClientCode =
      iyzicoClients.length > 1 ? selectedIyzicoClient : undefined;

    const initData = await initializeIyzicoPayment({
      orderId: order.id,
      paymentClientCode: paymentClientCode || undefined,
      orderNumber: !isAuthenticated ? order.orderNumber : undefined,
      email: guestEmail,
    });

    await refreshCart?.();
    if (!isAuthenticated) {
      await clearCart();
    }
    redirectToIyzicoPayment(initData.paymentPageUrl);
  };

  const handleHavalePay = async () => {
    if (!effectiveAddressId || (!isAuthenticated && !guestAddress)) {
      const description = uiLabel(checkout?.selectAddressError);
      if (description) toast.error(uiLabel(global?.errorTitle) ?? "", { description });
      navigate("/order");
      return;
    }

    const orderResponse = await createOrder(buildCreateOrderPayload("bank_transfer"));

    const order = orderResponse.data?.order;
    const instructions = orderResponse.data?.paymentInstructions;

    if (!order) {
      throw new Error(
        orderResponse.message || uiLabel(checkout?.orderCreateErrorFallback) || "Order create failed"
      );
    }

    if (!isAuthenticated && guestAddress?.email?.trim()) {
      saveGuestOrderAccess(order.id, order.orderNumber, guestAddress.email.trim());
    }

    await refreshCart?.();
    if (!isAuthenticated) {
      await clearCart();
    }

    if (instructions) {
      setHavaleInstructions({
        orderNumber: instructions.orderNumber || order.orderNumber,
        message: instructions.message,
        accounts: (instructions.accounts as BankAccount[]) || bankAccounts,
      });
      const title = uiLabel(checkout?.havaleSuccessTitle);
      const description = uiLabel(checkout?.havaleSuccessDescription);
      if (title || description) {
        toast.success(title ?? "", { description });
      }
    } else {
      const title = uiLabel(checkout?.havaleSuccessTitle);
      const description = uiLabel(checkout?.havaleSuccessDescription);
      if (title || description) {
        toast.success(title ?? "", { description });
      }
      navigate(`/order/${order.id}`);
    }
  };

  const handleSubmit = async () => {
    if (!contractsAccepted) {
      const title = uiLabel(checkout?.validationErrorTitle) ?? uiLabel(global?.errorTitle);
      const description = uiLabel(checkout?.contractsRequiredMessage);
      if (title || description) {
        toast.error(title ?? "", { description });
      }
      return;
    }

    try {
      setIsProcessing(true);
      if (paymentMethod === "iyzico") {
        await handleIyzicoPay();
      } else {
        await handleHavalePay();
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : (uiLabel(checkout?.paymentErrorFallback) ?? "");
      const title = uiLabel(checkout?.paymentErrorTitle) ?? uiLabel(global?.errorTitle);
      if (title || errorMessage) {
        toast.error(title ?? "", { description: errorMessage });
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const iyzicoPayLabel =
    uiLabel(checkout?.iyzicoPayButton)?.replace("{amount}", totalAmount.toFixed(2)) ??
    uiLabelOr(checkout?.iyzicoPayButton, `${totalAmount.toFixed(2)} TL Öde`);

  const submitButtonLabel =
    paymentMethod === "iyzico"
      ? iyzicoPayLabel
      : uiLabelOr(checkout?.createOrderBankTransferButton, "Siparişi Oluştur");

  const submitProcessingLabel =
    paymentMethod === "iyzico"
      ? uiLabelOr(checkout?.iyzicoRedirectingLabel, "Yönlendiriliyor…")
      : uiLabelOr(checkout?.createOrderBankTransferSubmitting, "Oluşturuluyor…");

  if (havaleInstructions) {
    return (
      <PageLayout variant="checkout">
        <div className="content-form max-w-lg">
          <div className="bg-card rounded-2xl shadow-sm border border-border/60 p-6 sm:p-8 space-y-5">
            {uiLabel(checkout?.havaleInstructionsTitle) && (
              <h1 className="text-lg font-semibold text-foreground">
                {checkout!.havaleInstructionsTitle}
              </h1>
            )}
            {uiLabel(checkout?.orderNumberLabel) && (
              <p className="text-sm text-muted-foreground">
                {checkout!.orderNumberLabel}{" "}
                <strong className="text-foreground">{havaleInstructions.orderNumber}</strong>
              </p>
            )}
            <p className="text-sm text-foreground leading-relaxed">{havaleInstructions.message}</p>
            <div className="space-y-3">
              {havaleInstructions.accounts.map((account) => (
                <div
                  key={account.id}
                  className="border border-border rounded-xl p-4 text-sm space-y-1 bg-muted/30"
                >
                  <p className="font-semibold text-foreground">{account.bankName}</p>
                  <p className="text-muted-foreground">{account.accountHolder}</p>
                  <p className="font-mono text-xs text-foreground">{account.iban}</p>
                </div>
              ))}
            </div>
            {uiLabel(checkout?.goToOrdersButton) && (
              <Button
                className="w-full rounded-xl h-11"
                onClick={() => navigate("/orders")}
              >
                {checkout!.goToOrdersButton}
              </Button>
            )}
          </div>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      variant="checkout"
      mobileBarOffset
      mobileBar={
        <CheckoutMobileBar
          totalLabel={uiLabelOr(checkout?.grandTotalLabel, "Genel Toplam")}
          totalAmount={totalAmount}
          actionLabel={submitButtonLabel}
          processingLabel={submitProcessingLabel}
          onAction={handleSubmit}
          disabled={loadingPaymentMeta || loadingCargo}
          isProcessing={isProcessing}
          actionIcon={paymentMethod === "iyzico" ? <ExternalLink className="w-4 h-4" /> : undefined}
          aboveAction={
            <CheckoutLegalConsent
              checked={contractsAccepted}
              onCheckedChange={setContractsAccepted}
            />
          }
          belowAction={<CheckoutPaymentKvkkNotice />}
        />
      }
    >
      <div className="content-medium">
          <CheckoutStepTabs
            activeStep={2}
            addressLabel={uiLabelOr(checkout?.addressTabLabel, "ADRES BİLGİLERİ")}
            paymentLabel={uiLabelOr(checkout?.paymentTabLabel, "ÖDEME BİLGİLERİ")}
            onAddressClick={() => navigate("/order")}
          />

          {!isAuthenticated && uiLabel(checkout?.alreadyHaveAccountText) && (
            <div className="rounded-2xl border border-border/60 bg-card px-5 py-3.5 mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm text-muted-foreground shadow-sm">
              <span>{checkout!.alreadyHaveAccountText}</span>
              {uiLabel(checkout?.loginLink) && (
                <button
                  type="button"
                  className="text-primary font-semibold hover:underline shrink-0"
                  onClick={() => navigate("/login", { state: { from: "/order/payment" } })}
                >
                  {checkout!.loginLink}
                </button>
              )}
            </div>
          )}

          <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
            <div className="lg:hidden">
              <CheckoutOrderSummary
                compact
                title={uiLabelOr(checkout?.orderSummaryTitle, "Sipariş Özeti")}
                cartItems={cartItems}
                cartTotal={cartTotal}
                shippingCost={shippingCost}
                totalAmount={totalAmount}
                cartTotalLabel={uiLabelOr(checkout?.cartTotalLabel, "Sepet Toplamı")}
                shippingFeeLabel={uiLabelOr(checkout?.shippingFeeLabel, "Kargo Ücreti")}
                grandTotalLabel={uiLabelOr(checkout?.grandTotalLabel, "Genel Toplam")}
              />
            </div>

            <div className="flex-1 space-y-4">
              {/* Shipping */}
              <div className="bg-card rounded-2xl shadow-sm border border-border/60 p-5 sm:p-6">
                <h2 className="text-base font-semibold text-foreground flex items-center gap-2 mb-5">
                  <Truck className="w-5 h-5 text-primary" />
                  {uiLabelOr(checkout?.shippingOptionsTitle, "Kargo Seçenekleri")}
                </h2>

                {loadingCargo ? (
                  <div className="flex items-center justify-center py-8 gap-2 text-muted-foreground">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="text-sm">
                      {uiLabelOr(checkout?.shippingLoadingLabel, "Kargo seçenekleri yükleniyor…")}
                    </span>
                  </div>
                ) : cargoOptions.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">
                    Kargo seçeneği bulunamadı.
                  </p>
                ) : (
                  <RadioGroup
                    value={selectedCargo}
                    onValueChange={setSelectedCargo}
                    className="space-y-3"
                  >
                    {cargoOptions.map((option) => {
                      const optionKey = option.id ?? option.name;
                      return (
                        <label key={optionKey} htmlFor={`cargo-${optionKey}`} className="cursor-pointer block">
                          <div
                            className={`flex items-start sm:items-center gap-3 sm:gap-4 p-3.5 sm:p-4 border-2 rounded-xl transition-all ${
                              selectedCargo === optionKey
                                ? "border-primary bg-primary/5 shadow-sm"
                                : "border-border hover:border-primary/40"
                            }`}
                          >
                            <RadioGroupItem value={optionKey} id={`cargo-${optionKey}`} className="mt-0.5 sm:mt-0" />
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-foreground">{option.name}</p>
                                  {option.description && (
                                    <p className="text-xs text-muted-foreground mt-0.5">{option.description}</p>
                                  )}
                                  {option.estimatedDays > 0 && (
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                      Tahmini teslimat: {option.estimatedDays} gün
                                    </p>
                                  )}
                                </div>
                                <span className="text-sm font-semibold text-primary sm:text-foreground shrink-0">
                                  {option.cost.toFixed(2)} TL
                                </span>
                              </div>
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </RadioGroup>
                )}
              </div>

              {/* Payment */}
              <div className="bg-card rounded-2xl shadow-sm border border-border/60 overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-border/60 bg-muted/30">
                  <h2 className="text-sm font-bold tracking-wide text-foreground uppercase flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-primary" />
                    {uiLabelOr(checkout?.paymentOptionsTitle, "ÖDEME SEÇENEKLERİ")}
                  </h2>
                </div>

                <div className="p-5 sm:p-6 space-y-4">
                <CheckoutLegalConsent
                  checked={contractsAccepted}
                  onCheckedChange={setContractsAccepted}
                />

                {loadingPaymentMeta ? (
                  <div className="flex items-center gap-2 text-muted-foreground py-8 justify-center">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="text-sm">
                      {uiLabelOr(checkout?.paymentLoadingLabel, "Ödeme seçenekleri yükleniyor…")}
                    </span>
                  </div>
                ) : (
                  <RadioGroup
                    value={paymentMethod}
                    onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}
                    className="space-y-3"
                  >
                    {/* iyzico */}
                    <div>
                      <label htmlFor="payment-iyzico" className="cursor-pointer block">
                        <div
                          className={`flex items-start sm:items-center gap-3 sm:gap-4 p-3.5 sm:p-4 border-2 rounded-xl transition-all ${
                            paymentMethod === "iyzico"
                              ? "border-primary bg-primary/5 shadow-sm"
                              : "border-border hover:border-primary/40"
                          }`}
                        >
                          <RadioGroupItem value="iyzico" id="payment-iyzico" className="mt-0.5 sm:mt-0" />
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                              {iyzicoLogoUrl ? (
                                <img
                                  src={getImageUrl(iyzicoLogoUrl)}
                                  alt="iyzico ile öde"
                                  className="h-7 w-auto object-contain self-start"
                                />
                              ) : (
                                <span className="font-bold text-[#1a9b79] text-base">iyzico ile Öde</span>
                              )}
                              <PaymentComplianceLogos
                                compliance={{
                                  ...siteSettings.paymentCompliance,
                                  iyzicoPayLogoUrl: undefined,
                                }}
                                className="flex items-center gap-2 flex-wrap"
                                imgClassName="h-4 sm:h-5 w-auto object-contain opacity-80"
                              />
                            </div>
                            <p className="text-xs text-muted-foreground mt-1.5">
                              Kredi / banka kartı ile güvenli ödeme
                            </p>
                          </div>
                          <Lock className="hidden sm:block w-4 h-4 text-primary shrink-0 opacity-60" />
                        </div>
                      </label>

                      {paymentMethod === "iyzico" && (
                        <div className="mt-3 ml-2 pl-4 border-l-2 border-primary/20 space-y-3">
                          {uiLabel(checkout?.iyzicoSecurityNote) && (
                            <div className="flex items-start gap-2.5 bg-muted/50 border border-border rounded-xl px-4 py-3 text-xs text-foreground">
                              <Shield className="w-4 h-4 flex-shrink-0 mt-0.5 text-primary" />
                              <span>{checkout!.iyzicoSecurityNote}</span>
                            </div>
                          )}

                          {iyzicoClients.length > 1 && (
                            <div className="space-y-2">
                              {iyzicoClients.map((client) => (
                                <label
                                  key={client.code}
                                  htmlFor={`iyzico-client-${client.code}`}
                                  className="cursor-pointer block"
                                >
                                  <div
                                    className={`flex items-center gap-3 p-3 border rounded-xl transition-all ${
                                      selectedIyzicoClient === client.code
                                        ? "border-primary/50 bg-primary/5"
                                        : "border-border hover:border-primary/30"
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      id={`iyzico-client-${client.code}`}
                                      name="iyzicoClient"
                                      value={client.code}
                                      checked={selectedIyzicoClient === client.code}
                                      onChange={() => setSelectedIyzicoClient(client.code)}
                                      className="accent-primary"
                                    />
                                    <div>
                                      <p className="text-sm font-medium">{client.name}</p>
                                      <p className="text-xs text-muted-foreground">{client.currency}</p>
                                    </div>
                                  </div>
                                </label>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Bank transfer */}
                    {bankTransferEnabled && (
                      <div>
                        <label htmlFor="payment-havale" className="cursor-pointer block">
                          <div
                            className={`flex items-start sm:items-center gap-3 sm:gap-4 p-3.5 sm:p-4 border-2 rounded-xl transition-all ${
                              paymentMethod === "havale"
                                ? "border-primary bg-primary/5 shadow-sm"
                                : "border-border hover:border-primary/40"
                            }`}
                          >
                            <RadioGroupItem value="havale" id="payment-havale" className="mt-2 sm:mt-0" />
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 shrink-0">
                              <Building2 className="w-5 h-5 text-blue-600" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-foreground">
                                {uiLabelOr(checkout?.bankTransferTitle, "Havale / EFT")}
                              </p>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                {uiLabelOr(
                                  checkout?.bankTransferSubtitle,
                                  "Banka hesabına havale ile ödeme"
                                )}
                              </p>
                            </div>
                          </div>
                        </label>

                        {paymentMethod === "havale" && (
                          <div className="mt-3 ml-2 pl-4 border-l-2 border-blue-200/60 space-y-3">
                            {uiLabel(checkout?.bankTransferNote) && (
                              <p className="text-xs text-muted-foreground leading-relaxed">
                                {checkout!.bankTransferNote}
                              </p>
                            )}
                            {loadingBanks ? (
                              <div className="flex items-center gap-2 text-muted-foreground py-2">
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span className="text-xs">Hesap bilgileri yükleniyor…</span>
                              </div>
                            ) : bankAccounts.length === 0 ? (
                              <p className="text-xs text-muted-foreground">Banka hesabı tanımlı değil.</p>
                            ) : (
                              bankAccounts.map((account) => (
                                <div
                                  key={account.id}
                                  className="border border-border rounded-xl p-4 text-xs bg-muted/30"
                                >
                                  <p className="font-semibold text-foreground text-sm">{account.bankName}</p>
                                  <p className="text-muted-foreground mt-0.5">{account.accountHolder}</p>
                                  <p className="font-mono text-foreground mt-2 text-xs break-all">
                                    {account.iban}
                                  </p>
                                  {uiLabel(checkout?.copyIbanButton) && (
                                    <button
                                      type="button"
                                      onClick={() => handleCopyIban(account.iban, account.id)}
                                      className="mt-2.5 text-primary flex items-center gap-1.5 text-xs font-medium hover:underline"
                                    >
                                      {copiedIban === account.id ? (
                                        <CheckCheck className="w-3.5 h-3.5" />
                                      ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                      )}
                                      {checkout!.copyIbanButton}
                                    </button>
                                  )}
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </RadioGroup>
                )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate("/order")}
                className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                {uiLabelOr(checkout?.addressTabLabel, "Adres bilgilerine dön")}
              </button>
            </div>

            {/* Desktop sidebar */}
            <div className="hidden lg:block w-80 flex-shrink-0 space-y-4 sticky top-6 self-start">
              <CheckoutOrderSummary
                title={uiLabelOr(checkout?.orderSummaryTitle, "Sipariş Özeti")}
                cartItems={cartItems}
                cartTotal={cartTotal}
                shippingCost={shippingCost}
                totalAmount={totalAmount}
                cartTotalLabel={uiLabelOr(checkout?.cartTotalLabel, "Sepet Toplamı")}
                shippingFeeLabel={uiLabelOr(checkout?.shippingFeeLabel, "Kargo Ücreti")}
                grandTotalLabel={uiLabelOr(checkout?.grandTotalLabel, "Genel Toplam")}
                moreItemsNote={uiLabelOr(checkout?.moreItemsNote, "+{count} ürün daha")}
              />

              <div className="space-y-3">
                <Button
                  onClick={handleSubmit}
                  disabled={isProcessing || loadingPaymentMeta || loadingCargo}
                  className="w-full rounded-xl h-12 text-sm font-bold shadow-lg shadow-primary/20 disabled:opacity-50"
                >
                  {isProcessing ? (
                    <span className="flex items-center gap-2 justify-center">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {submitProcessingLabel}
                    </span>
                  ) : (
                    <span className="flex items-center gap-2 justify-center">
                      {paymentMethod === "iyzico" && <ExternalLink className="w-4 h-4" />}
                      {submitButtonLabel}
                    </span>
                  )}
                </Button>

                <CheckoutPaymentKvkkNotice />

                {paymentMethod === "iyzico" && (
                  <PaymentComplianceLogos
                    compliance={siteSettings.paymentCompliance}
                    className="flex flex-wrap items-center justify-center gap-3 pt-1 opacity-70"
                    imgClassName="h-5 w-auto object-contain"
                  />
                )}
              </div>
            </div>
          </div>
      </div>
    </PageLayout>
  );
};

export default OrderPayment;
