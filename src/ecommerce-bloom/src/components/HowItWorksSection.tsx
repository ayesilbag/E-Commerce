import { CheckCircle2, CreditCard, PackageCheck, ShieldCheck } from "lucide-react";

const STEPS = [
  {
    step: "01",
    icon: CreditCard,
    title: "iyzico ile Güvenle Öde",
    description:
      "3D Secure ve iyzico altyapısıyla ödemeniz güvenle alınır; ürün elinize ulaşana kadar koruma altında tutulur.",
  },
  {
    step: "02",
    icon: PackageCheck,
    title: "Kargon Gelsin, Kontrol Et",
    description:
      "Siparişiniz özenle paketlenip hızlı kargo ile kapınıza teslim edilir; ürünü inceleyip kontrol edersiniz.",
  },
  {
    step: "03",
    icon: CheckCircle2,
    title: "Onayla veya 14 Gün İade Et",
    description:
      "Her şey beklediğiniz gibiyse alışverişi onaylarsınız; memnun kalmazsanız 14 gün içinde kolayca iade edersiniz.",
  },
];

const HowItWorksSection = () => {
  return (
    <section className="py-10 md:py-14 bg-background border-b border-border/60">
      <div className="container-custom px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-400 mb-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Sıfır Risk Sistemi
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight">
              Güvenli Alışveriş Nasıl Çalışır?
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md">
            Her siparişinizde ödeme güvenliğinden teslimata kadar tüm süreç şeffaf ve güvence altındadır.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {STEPS.map(({ step, icon: Icon, title, description }) => (
            <div
              key={step}
              className="group relative overflow-hidden rounded-3xl bg-card border border-border/80 p-6 shadow-xs hover:shadow-lg hover:border-emerald-500/40 hover:-translate-y-0.5 transition-all duration-300"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 rounded-2xl bg-[#0B1F1A] text-emerald-400 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                  <Icon className="w-5 h-5" strokeWidth={1.9} />
                </div>
                <span className="text-2xl font-extrabold text-muted-foreground/25 tracking-tight">
                  {step}
                </span>
              </div>
              <h3 className="text-base font-bold text-foreground mb-1.5">{title}</h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
