import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '@/components/layout/PageLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { MapPin, ArrowRight, Trash2, Plus, UserRound } from 'lucide-react';
import CheckoutStepTabs from '@/components/checkout/CheckoutStepTabs';
import CheckoutOrderSummary from '@/components/checkout/CheckoutOrderSummary';
import CheckoutMobileBar from '@/components/checkout/CheckoutMobileBar';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { useAddresses } from '@/contexts/AddressContext';
import type { CreateAddressRequest } from '@/types';
import { toast } from 'sonner';
import { Label } from '@/components/ui/label';
import { uiLabel, uiLabelOr, useAppPagesUi } from '@/hooks/useAppPagesUi';
import { TURKEY_CITIES, getTurkeyDistricts } from '@/constants/turkey-locations';
import { getShippingMethods } from '@/services/shipping.service';
import {
  addGuestAddress,
  loadGuestAddresses,
  removeGuestAddress,
  type GuestAddress,
} from '@/lib/guest-checkout';

type AddressFormData = CreateAddressRequest & { email?: string };

const Order = () => {
  const navigate = useNavigate();
  const { cartItems, cartTotal } = useCart();
  const { isAuthenticated } = useAuth();
  const { addresses: savedAddresses, addAddress, removeAddress } = useAddresses();
  const [guestAddresses, setGuestAddresses] = useState<GuestAddress[]>(() =>
    isAuthenticated ? [] : loadGuestAddresses()
  );

  const addresses = isAuthenticated
    ? savedAddresses
    : guestAddresses.map((address) => ({
        id: address.id,
        fullName: address.fullName,
        email: address.email,
        phone: address.phone,
        address: address.address,
        city: address.city,
        district: address.district,
        postalCode: address.postalCode,
        country: address.country,
        isDefault: address.isDefault,
        type: 'home' as const,
      }));

  const checkout = useAppPagesUi()?.checkout;
  const global = useAppPagesUi()?.global;
  const isGuestCheckout = !isAuthenticated;

  const cities = TURKEY_CITIES;
  const districtsByCity = checkout?.districtsByCity ?? {};
  const defaultCountry = checkout?.defaultCountry ?? 'Türkiye';

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [showAddForm, setShowAddForm] = useState(
    () => !isAuthenticated && loadGuestAddresses().length === 0
  );
  const [districts, setDistricts] = useState<string[]>([]);
  const [shippingCost, setShippingCost] = useState(0);
  const [invalidFields, setInvalidFields] = useState<Partial<Record<keyof AddressFormData, boolean>>>({});

  const emptyFormData = (): AddressFormData => ({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    district: '',
    postalCode: '',
    country: defaultCountry,
    isDefault: false,
    type: 0,
  });

  const [formData, setFormData] = useState<AddressFormData>(emptyFormData());

  useEffect(() => {
    if (cartItems.length === 0) {
      navigate('/shop', { replace: true });
    }
  }, [cartItems.length, navigate]);

  useEffect(() => {
    setSelectedAddressId((prev) => prev ?? addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? null);
  }, [addresses]);

  useEffect(() => {
    getShippingMethods()
      .then((methods) => {
        if (methods.length > 0) setShippingCost(methods[0].cost);
      })
      .catch(() => {});
  }, []);

  const handleCityChange = (cityName: string) => {
    setFormData((prev) => ({ ...prev, city: cityName, district: '' }));
    setDistricts(getTurkeyDistricts(cityName, districtsByCity));
    if (invalidFields.city) setInvalidFields((prev) => ({ ...prev, city: undefined }));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    const field = name as keyof AddressFormData;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    }));
    if (invalidFields[field]) {
      setInvalidFields((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validateForm = (): boolean => {
    const errors: Partial<Record<keyof AddressFormData, boolean>> = {};
    if (!formData.fullName.trim()) errors.fullName = true;
    if (!formData.phone.trim()) errors.phone = true;
    if (!formData.address.trim()) errors.address = true;
    if (!formData.city) errors.city = true;
    if (!formData.district) errors.district = true;
    if (!formData.postalCode.trim()) errors.postalCode = true;
    if (isGuestCheckout && !formData.email?.trim()) errors.email = true;

    setInvalidFields(errors);
    if (Object.keys(errors).length > 0) {
      toast.error(
        uiLabelOr(checkout?.validationErrorTitle, uiLabelOr(global?.errorTitle, 'Eksik bilgi')),
        {
          description: uiLabelOr(
            checkout?.validationErrorMessage,
            'Lütfen tüm zorunlu alanları doldurun.'
          ),
        }
      );
      return false;
    }
    return true;
  };

  const handleAddAddress = async () => {
    if (!validateForm()) return;

    try {
      setIsAdding(true);
      if (isAuthenticated) {
        const newAddress = await addAddress(formData);
        setSelectedAddressId(newAddress.id);
      } else {
        const newAddress = addGuestAddress(formData);
        setGuestAddresses(loadGuestAddresses());
        setSelectedAddressId(newAddress.id);
      }

      setFormData(emptyFormData());
      setDistricts([]);
      setShowAddForm(false);
      setInvalidFields({});
    } catch (error) {
      console.error('Error adding address:', error);
    } finally {
      setIsAdding(false);
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    const confirmMessage = uiLabelOr(
      checkout?.deleteAddressConfirm,
      'Bu adresi silmek istediğinize emin misiniz?'
    );
    if (!window.confirm(confirmMessage)) return;

    try {
      if (isAuthenticated) {
        await removeAddress(addressId);
      } else {
        const next = removeGuestAddress(addressId);
        setGuestAddresses(next);
        if (next.length === 0) setShowAddForm(true);
      }

      if (selectedAddressId === addressId) {
        setSelectedAddressId(null);
      }
    } catch (error) {
      console.error('Delete error:', error);
    }
  };

  const handleContinueToPayment = () => {
    if (!selectedAddressId) {
      toast.error(
        uiLabelOr(checkout?.validationErrorTitle, uiLabelOr(global?.errorTitle, 'Adres gerekli')),
        {
          description: uiLabelOr(
            checkout?.selectAddressError,
            'Devam etmek için teslimat adresinizi ekleyin ve seçin.'
          ),
        }
      );
      if (addresses.length === 0) setShowAddForm(true);
      return;
    }
    navigate('/order/payment', {
      state: isAuthenticated ? { selectedAddressId } : { guestAddressId: selectedAddressId },
    });
  };

  const totalAmount = cartTotal + shippingCost;
  const showInlineForm = showAddForm || (isGuestCheckout && addresses.length === 0);
  const sectionTitle = isGuestCheckout
    ? uiLabelOr(checkout?.guestCheckoutTitle, 'Teslimat Bilgileri')
    : uiLabelOr(checkout?.savedAddressesTitle, 'Kayıtlı Adreslerim');

  const inputErrorClass = (field: keyof AddressFormData) =>
    invalidFields[field] ? 'border-red-500 focus-visible:ring-red-500' : '';

  return (
    <PageLayout
      variant="checkout"
      mobileBarOffset
      mobileBar={
        <CheckoutMobileBar
          totalLabel={uiLabelOr(checkout?.grandTotalLabel, 'Genel Toplam')}
          totalAmount={totalAmount}
          actionLabel={uiLabelOr(checkout?.continueToPaymentButton, 'Ödemeye Geç')}
          onAction={handleContinueToPayment}
          actionIcon={<ArrowRight className="w-4 h-4" />}
        />
      }
    >
      <div className="content-medium">
          <CheckoutStepTabs
            activeStep={1}
            addressLabel={uiLabelOr(checkout?.addressTabLabel, 'ADRES BİLGİLERİ')}
            paymentLabel={uiLabelOr(checkout?.paymentTabLabel, 'ÖDEME BİLGİLERİ')}
            onPaymentClick={handleContinueToPayment}
          />

          <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
            <div className="lg:hidden">
              <CheckoutOrderSummary
                compact
                title={uiLabelOr(checkout?.orderSummaryTitle, 'Sipariş Özeti')}
                cartItems={cartItems}
                cartTotal={cartTotal}
                shippingCost={shippingCost}
                totalAmount={totalAmount}
                cartTotalLabel={uiLabelOr(checkout?.cartTotalLabel, 'Sepet Toplamı')}
                shippingFeeLabel={uiLabelOr(checkout?.shippingFeeLabel, 'Kargo Ücreti')}
                grandTotalLabel={uiLabelOr(checkout?.grandTotalLabel, 'Genel Toplam')}
              />
            </div>

            <div className="flex-1 space-y-4">
              {isGuestCheckout && (
                <div className="rounded-2xl border border-primary/20 bg-primary/5 px-5 py-4">
                  <p className="text-sm font-semibold text-foreground">
                    {uiLabelOr(checkout?.guestCheckoutTitle, 'Üye olmadan devam ediyorsunuz')}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {uiLabelOr(
                      checkout?.guestCheckoutSubtitle,
                      'Sipariş takibi ve ödeme bildirimleri için e-posta adresinizi doğru girin.'
                    )}
                  </p>
                </div>
              )}

              <div className="bg-card rounded-2xl shadow-sm border border-border/60 p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
                  <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-primary shrink-0" />
                    {sectionTitle}
                  </h2>
                  {addresses.length > 0 && !showInlineForm && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-xl w-full sm:w-auto"
                      onClick={() => setShowAddForm(true)}
                    >
                      <Plus className="w-4 h-4 mr-1.5" />
                      {uiLabelOr(checkout?.addAddressButton, 'Yeni Adres Ekle')}
                    </Button>
                  )}
                </div>

                {addresses.length > 0 && !showInlineForm && (
                  <RadioGroup
                    value={selectedAddressId || ''}
                    onValueChange={setSelectedAddressId}
                    className="space-y-3"
                  >
                    {addresses.map((address) => (
                      <div key={address.id}>
                        <label htmlFor={`address-${address.id}`} className="cursor-pointer block">
                          <div
                            className={`flex items-start gap-4 p-4 border-2 rounded-xl transition-all ${
                              selectedAddressId === address.id
                                ? 'border-primary bg-primary/5 shadow-sm'
                                : 'border-border hover:border-primary/40'
                            }`}
                          >
                            <RadioGroupItem value={address.id} id={`address-${address.id}`} className="mt-1" />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                                <h3 className="font-medium text-foreground">{address.fullName}</h3>
                                {address.isDefault && (
                                  <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
                                    {uiLabelOr(checkout?.defaultAddressBadge, 'Varsayılan')}
                                  </span>
                                )}
                              </div>
                              {'email' in address && address.email && (
                                <p className="text-sm text-muted-foreground">{address.email}</p>
                              )}
                              {address.phone && (
                                <p className="text-sm text-muted-foreground">
                                  {uiLabelOr(checkout?.phonePrefix, 'Tel:')} {address.phone}
                                </p>
                              )}
                              <p className="text-sm text-muted-foreground mt-1">{address.address}</p>
                              <p className="text-sm text-muted-foreground">
                                {address.district} / {address.city} — {address.postalCode}
                              </p>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.preventDefault();
                                handleDeleteAddress(address.id);
                              }}
                              className="text-muted-foreground hover:text-red-600 hover:bg-red-50 shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </label>
                      </div>
                    ))}
                  </RadioGroup>
                )}

                {addresses.length === 0 && !showInlineForm && isAuthenticated && (
                  <div className="border-2 border-dashed border-border rounded-xl p-10 text-center">
                    <MapPin className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
                    <p className="text-muted-foreground mb-4">
                      {uiLabelOr(checkout?.noAddressYet, 'Henüz kayıtlı adresiniz yok.')}
                    </p>
                    <Button className="rounded-xl" onClick={() => setShowAddForm(true)}>
                      <Plus className="w-4 h-4 mr-2" />
                      {uiLabelOr(checkout?.addAddressButton, 'Adres Ekle')}
                    </Button>
                  </div>
                )}

                {showInlineForm && (
                  <div className={addresses.length > 0 ? 'mt-6 pt-6 border-t border-border' : ''}>
                    <h3 className="text-sm font-semibold text-foreground mb-5 flex items-center gap-2">
                      <UserRound className="w-4 h-4 text-primary" />
                      {uiLabelOr(checkout?.addAddressTitle, 'Teslimat Adresi')}
                    </h3>
                    <form className="space-y-5" onSubmit={(e) => e.preventDefault()}>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-sm font-medium text-foreground">
                            {uiLabelOr(checkout?.fullNameLabel, 'Ad Soyad *')}
                          </Label>
                          <Input
                            name="fullName"
                            value={formData.fullName}
                            onChange={handleChange}
                            placeholder={uiLabelOr(checkout?.fullNamePlaceholder, 'Adınız Soyadınız')}
                            className={`mt-1.5 rounded-xl h-11 ${inputErrorClass('fullName')}`}
                          />
                        </div>

                        {isGuestCheckout && (
                          <div>
                            <Label className="text-sm font-medium text-foreground">
                              {uiLabelOr(checkout?.emailLabel, 'E-Posta *')}
                            </Label>
                            <Input
                              name="email"
                              type="email"
                              value={formData.email ?? ''}
                              onChange={handleChange}
                              placeholder={uiLabelOr(checkout?.emailPlaceholder, 'ornek@email.com')}
                              className={`mt-1.5 rounded-xl h-11 ${inputErrorClass('email')}`}
                            />
                          </div>
                        )}

                        <div className={isGuestCheckout ? '' : 'sm:col-span-2'}>
                          <Label className="text-sm font-medium text-foreground">
                            {uiLabelOr(checkout?.phoneLabel, 'Telefon *')}
                          </Label>
                          <Input
                            name="phone"
                            value={formData.phone}
                            onChange={handleChange}
                            placeholder="+90 555 123 4567"
                            className={`mt-1.5 rounded-xl h-11 ${inputErrorClass('phone')}`}
                          />
                        </div>
                      </div>

                      <div>
                        <Label className="text-sm font-medium text-foreground">
                          {uiLabelOr(checkout?.addressLabel, 'Adres *')}
                        </Label>
                        <Input
                          name="address"
                          value={formData.address}
                          onChange={handleChange}
                          placeholder={uiLabelOr(checkout?.addressPlaceholder, 'Mahalle, sokak, bina no, daire')}
                          className={`mt-1.5 rounded-xl h-11 ${inputErrorClass('address')}`}
                        />
                      </div>

                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-sm font-medium text-foreground">
                            {uiLabelOr(checkout?.cityLabel, 'Şehir *')}
                          </Label>
                          <Select value={formData.city} onValueChange={handleCityChange}>
                            <SelectTrigger className={`mt-1.5 rounded-xl h-11 ${inputErrorClass('city')}`}>
                              <SelectValue placeholder={uiLabelOr(checkout?.cityPlaceholder, 'Şehir seçin')} />
                            </SelectTrigger>
                            <SelectContent>
                              {cities.map((city) => (
                                <SelectItem key={city} value={city}>
                                  {city}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label className="text-sm font-medium text-foreground">
                            {uiLabelOr(checkout?.districtLabel, 'İlçe *')}
                          </Label>
                          <Select
                            value={formData.district}
                            onValueChange={(value) => {
                              setFormData((prev) => ({ ...prev, district: value }));
                              if (invalidFields.district) {
                                setInvalidFields((prev) => ({ ...prev, district: undefined }));
                              }
                            }}
                            disabled={!formData.city}
                          >
                            <SelectTrigger className={`mt-1.5 rounded-xl h-11 ${inputErrorClass('district')}`}>
                              <SelectValue
                                placeholder={
                                  formData.city
                                    ? uiLabelOr(checkout?.districtPlaceholder, 'İlçe seçin')
                                    : uiLabelOr(checkout?.districtSelectCityFirst, 'Önce şehir seçin')
                                }
                              />
                            </SelectTrigger>
                            <SelectContent>
                              {districts.map((district) => (
                                <SelectItem key={district} value={district}>
                                  {district}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="max-w-xs">
                        <Label className="text-sm font-medium text-foreground">
                          {uiLabelOr(checkout?.postalCodeLabel, 'Posta Kodu *')}
                        </Label>
                        <Input
                          name="postalCode"
                          value={formData.postalCode}
                          onChange={handleChange}
                          placeholder="34000"
                          className={`mt-1.5 rounded-xl h-11 ${inputErrorClass('postalCode')}`}
                        />
                      </div>

                      {isAuthenticated && (
                        <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
                          <input
                            type="checkbox"
                            name="isDefault"
                            checked={formData.isDefault}
                            onChange={handleChange}
                            className="w-4 h-4 rounded border-border"
                          />
                          {uiLabelOr(checkout?.defaultAddressCheckbox, 'Varsayılan adres olarak kaydet')}
                        </label>
                      )}

                      <div className="flex flex-col sm:flex-row gap-3 pt-1">
                        <Button
                          type="button"
                          className="flex-1 rounded-xl h-11"
                          onClick={handleAddAddress}
                          disabled={isAdding}
                        >
                          {isAdding
                            ? uiLabelOr(checkout?.saveAddressSubmitting, 'Kaydediliyor…')
                            : uiLabelOr(checkout?.saveAddressButton, 'Adresi Kaydet')}
                        </Button>
                        {addresses.length > 0 && (
                          <Button
                            type="button"
                            variant="outline"
                            className="flex-1 rounded-xl h-11"
                            onClick={() => {
                              setShowAddForm(false);
                              setFormData(emptyFormData());
                              setDistricts([]);
                              setInvalidFields({});
                            }}
                          >
                            {uiLabelOr(checkout?.cancelButton, 'İptal')}
                          </Button>
                        )}
                      </div>
                    </form>
                  </div>
                )}
              </div>
            </div>

            <div className="hidden lg:block w-80 flex-shrink-0 space-y-4 sticky top-6 self-start">
              <CheckoutOrderSummary
                title={uiLabelOr(checkout?.orderSummaryTitle, 'Sipariş Özeti')}
                cartItems={cartItems}
                cartTotal={cartTotal}
                shippingCost={shippingCost}
                totalAmount={totalAmount}
                cartTotalLabel={uiLabelOr(checkout?.cartTotalLabel, 'Sepet Toplamı')}
                shippingFeeLabel={uiLabelOr(checkout?.shippingFeeLabel, 'Kargo Ücreti')}
                grandTotalLabel={uiLabelOr(checkout?.grandTotalLabel, 'Genel Toplam')}
                moreItemsNote={uiLabelOr(checkout?.moreItemsNote, '+{count} ürün daha')}
              />

              <Button
                className="w-full rounded-xl h-12 text-sm font-semibold shadow-lg shadow-primary/20"
                onClick={handleContinueToPayment}
              >
                {uiLabelOr(checkout?.continueToPaymentButton, 'Ödemeye Geç')}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
      </div>
    </PageLayout>
  );
};

export default Order;
