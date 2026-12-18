type CheckoutStepTabsProps = {
  activeStep: 1 | 2;
  addressLabel: string;
  paymentLabel: string;
  onAddressClick?: () => void;
  onPaymentClick?: () => void;
};

const shortLabel = (label: string, fallback: string) => {
  const text = label.trim() || fallback;
  if (text.length <= 12) return text;
  const words = text.split(/\s+/);
  if (words.length > 1) return words[0];
  return text.slice(0, 10);
};

const CheckoutStepTabs = ({
  activeStep,
  addressLabel,
  paymentLabel,
  onAddressClick,
  onPaymentClick,
}: CheckoutStepTabsProps) => {
  const addressShort = shortLabel(addressLabel, 'Adres');
  const paymentShort = shortLabel(paymentLabel, 'Ödeme');

  const stepClass = (step: 1 | 2) => {
    const active = activeStep === step;
    return active
      ? 'bg-primary text-primary-foreground'
      : 'bg-muted text-muted-foreground hover:bg-muted/80';
  };

  const badgeClass = (step: 1 | 2) => {
    const active = activeStep === step;
    return active
      ? 'bg-white/20 text-inherit border-transparent'
      : 'bg-background text-muted-foreground border-border';
  };

  const StepOne = onAddressClick ? 'button' : 'div';
  const StepTwo = onPaymentClick ? 'button' : 'div';

  return (
    <div className="flex rounded-2xl overflow-hidden shadow-sm mb-4 sm:mb-6 border border-border/60">
      <StepOne
        type={onAddressClick ? 'button' : undefined}
        onClick={onAddressClick}
        className={`flex-1 py-3 sm:py-4 px-2 sm:px-4 text-xs sm:text-sm font-semibold tracking-wide transition-colors flex items-center justify-center gap-1.5 sm:gap-2 ${stepClass(1)}`}
      >
        <span
          className={`flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-full text-[10px] sm:text-xs border shrink-0 ${badgeClass(1)}`}
        >
          1
        </span>
        <span className="sm:hidden">{addressShort}</span>
        <span className="hidden sm:inline">{addressLabel}</span>
      </StepOne>

      <StepTwo
        type={onPaymentClick ? 'button' : undefined}
        onClick={onPaymentClick}
        className={`flex-1 py-3 sm:py-4 px-2 sm:px-4 text-xs sm:text-sm font-semibold tracking-wide transition-colors flex items-center justify-center gap-1.5 sm:gap-2 ${stepClass(2)}`}
      >
        <span
          className={`flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-full text-[10px] sm:text-xs border shrink-0 ${badgeClass(2)}`}
        >
          2
        </span>
        <span className="sm:hidden">{paymentShort}</span>
        <span className="hidden sm:inline">{paymentLabel}</span>
      </StepTwo>
    </div>
  );
};

export default CheckoutStepTabs;
