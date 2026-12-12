import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Info,
  Loader2,
  Lock,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ebookConfig,
  isValidBdMobile,
  normalizeBdMobile,
  toBengaliDigits,
  type PackageOption,
} from '../config/ebookConfig';
import { trackInitiateCheckout, trackPurchase } from '../utils/pixel';

interface OrderFormSectionProps {
  selectedPackageId: PackageOption['id'];
  onSelectPackage: (id: PackageOption['id']) => void;
}

type PaymentMethod = 'bkash' | 'nagad';

interface FormErrors {
  name?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  senderNumber?: string;
  trxId?: string;
}

function BkashBadgeIcon() {
  return (
    <span
      aria-hidden="true"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FCE7F3] text-[#E2136E] shadow-2xs"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <path
          d="M4 13.5L11.2 4.5L13.8 11.4L20 9.5L13.3 19.5L10.7 13.5L4 13.5Z"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}

function NagadBadgeIcon() {
  return (
    <span
      aria-hidden="true"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFEDD5] text-[#EA580C] shadow-2xs"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2.2" />
        <path
          d="M9 15.5V8.5L15 15.5V8.5"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function OrderFormSection({
  selectedPackageId,
  onSelectPackage,
}: OrderFormSectionProps) {
  const [orderBumpAdded, setOrderBumpAdded] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bkash');
  const [copiedMethod, setCopiedMethod] = useState<PaymentMethod | null>(null);
  const [mobileStepsOpen, setMobileStepsOpen] = useState(true);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [city, setCity] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [coupon] = useState('');
  const [discount] = useState(0);
  const [showPublic, setShowPublic] = useState(false);
  const [website, setWebsite] = useState(''); // Honeypot field (hidden, must stay empty)

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [copiedOrderId, setCopiedOrderId] = useState(false);

  const shouldReduceMotion = useReducedMotion();

  const [submittedOrder, setSubmittedOrder] = useState<{
    orderId: string;
    packageTitle: string;
    email: string;
    total: number;
  } | null>(null);

  const activePackage =
    ebookConfig.order.packages.find((pkg) => pkg.id === selectedPackageId) ??
    ebookConfig.order.packages[0];

  const bumpPrice = orderBumpAdded ? ebookConfig.order.orderBump.price : 0;
  const totalAmount = Math.max(0, activePackage.price + bumpPrice - discount);
  const formattedTotalBn = `৳${toBengaliDigits(totalAmount)}`;

  const paymentCfg = ebookConfig.order.payment;
  const selectedMethodCfg = ebookConfig.order.paymentMethods[paymentMethod];

  const handleCopyNumber = async (
    e: React.MouseEvent<HTMLButtonElement>,
    method: PaymentMethod,
    numberValue: string,
  ) => {
    e.stopPropagation();
    const clean = numberValue.replace(/-/g, '');
    try {
      await navigator.clipboard.writeText(clean);
      setCopiedMethod(method);
      window.setTimeout(() => {
        setCopiedMethod((prev) => (prev === method ? null : prev));
      }, 2200);
    } catch {
      setCopiedMethod(null);
    }
  };

  const handleCopyOrderId = async () => {
    if (!submittedOrder) return;
    try {
      await navigator.clipboard.writeText(submittedOrder.orderId);
      setCopiedOrderId(true);
      window.setTimeout(() => setCopiedOrderId(false), 2200);
    } catch {
      setCopiedOrderId(false);
    }
  };

  const handleSelectMethod = (method: PaymentMethod) => {
    setPaymentMethod(method);
    setMobileStepsOpen(true);
  };

  const handlePackageChange = (pkg: PackageOption) => {
    onSelectPackage(pkg.id);
    trackInitiateCheckout({
      packageId: pkg.id,
      packageName: pkg.title,
      value: Math.max(0, pkg.price + bumpPrice - discount),
    });
  };

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    if (!name.trim() || name.trim().length < 2) {
      nextErrors.name = 'আপনার পুরো নাম লিখুন';
    }
    if (!isValidBdMobile(phone)) {
      nextErrors.phone = 'সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 01XXXXXXXXX)';
    }
    if (whatsapp.trim() && !isValidBdMobile(whatsapp)) {
      nextErrors.whatsapp = 'সঠিক ১১ ডিজিটের WhatsApp নম্বর দিন অথবা ফাঁকা রাখুন';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'ডেলিভারির জন্য একটি সঠিক ইমেইল দিন';
    }
    if (!isValidBdMobile(senderNumber)) {
      nextErrors.senderNumber =
        'সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 01XXXXXXXXX)';
    }
    if (!trxId.trim() || trxId.trim().length < 8) {
      nextErrors.trxId = 'কমপক্ষে ৮ অক্ষরের সঠিক ট্রানজেকশন আইডি (TrxID) লিখুন';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const submitOrderRequest = async () => {
    if (isSubmitting) return;
    if (!validate()) return;

    setIsSubmitting(true);
    setSubmitError(null);

    const normalizedPhone = normalizeBdMobile(phone);
    const normalizedWhatsapp = whatsapp.trim() ? normalizeBdMobile(whatsapp) : '';
    const normalizedSenderNumber = normalizeBdMobile(senderNumber);

    try {
      const response = await fetch('/api/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          phone: normalizedPhone,
          whatsapp: normalizedWhatsapp,
          email: email.trim(),
          city: city.trim() || 'বাংলাদেশ',
          pkg: activePackage.id,
          bump: orderBumpAdded,
          bumpPrice,
          coupon,
          discount,
          total: totalAmount,
          method: paymentMethod,
          senderNumber: normalizedSenderNumber,
          trxId: trxId.trim().toUpperCase(),
          source: typeof window !== 'undefined' ? window.location.pathname : 'landing',
          showPublic,
          website,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      const payload = contentType.includes('application/json')
        ? await response.json()
        : null;

      if (!response.ok || !payload?.ok) {
        setSubmitError(
          payload?.message ||
            'সার্ভারে অর্ডার পাঠাতে সমস্যা হয়েছে। দয়া করে আবার চেষ্টা করুন অথবা WhatsApp-এ যোগাযোগ করুন।',
        );
        return;
      }

      const confirmedOrderId = String(payload.orderId || '');
      trackPurchase({
        orderId: confirmedOrderId,
        packageId: activePackage.id,
        packageName: activePackage.title,
        value: totalAmount,
      });

      setSubmittedOrder({
        orderId: confirmedOrderId,
        packageTitle: activePackage.title,
        email: email.trim(),
        total: totalAmount,
      });
    } catch {
      setSubmitError(
        'নেটওয়ার্ক সমস্যার কারণে অর্ডার সম্পন্ন হয়নি। অনুগ্রহ করে ইন্টারনেট সংযোগ যাচাই করে আবার চেষ্টা করুন।',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void submitOrderRequest();
  };

  const supportWaUrl = `https://wa.me/${paymentCfg.supportWhatsappNumber}?text=${encodeURIComponent(
    `আসসালামু আলাইকুম ${ebookConfig.brand.name}, আমি ${ebookConfig.book.shortTitle} অর্ডারের পেমেন্ট (${formattedTotalBn}) সম্পর্কে সহায়তা চাই।`,
  )}`;

  if (submittedOrder) {
    return (
      <section id="order" className="px-4 sm:px-10 lg:px-14 py-14 lg:py-20">
        <div className="mx-auto max-w-2xl rounded-[32px] bg-white p-7 sm:p-10 text-center shadow-[0_20px_50px_rgba(11,25,60,0.08)]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
          </div>
          <p className="mt-4 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#D97706]">
            {ebookConfig.brand.name} · ORDER RECEIVED
          </p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#0A0E17]">
            ধন্যবাদ! {ebookConfig.brand.name} থেকে আপনার কপি ইমেইলে পাঠানো হবে
          </h2>
          <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600">
            আপনার অর্ডারটি সফলভাবে গৃহীত হয়েছে। পেমেন্ট যাচাই হওয়ার পর সাধারণত {paymentCfg.deliveryTime} মধ্যেই{' '}
            <strong className="text-[#0A0E17]">{submittedOrder.email}</strong> ঠিকানায় PDF ডাউনলোড লিংক পৌঁছে যাবে।
          </p>

          {/* Order ID Copy Box */}
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-[#FDAC09]/40 bg-[#FFFBEB] px-5 py-3.5">
            <div className="text-left">
              <p className="text-[11px] font-semibold text-slate-500">আপনার অর্ডার আইডি</p>
              <p className="font-display text-lg font-extrabold text-[#0A0E17] tabular-nums">
                {submittedOrder.orderId}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyOrderId}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#0A0E17] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0B193C] transition-colors cursor-pointer"
            >
              {copiedOrderId ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#FDAC09]" aria-hidden="true" />
                  <span>কপি হয়েছে ✓</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>অর্ডার আইডি কপি করুন</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-4 rounded-2xl bg-[#F5F7FA] p-5 text-left text-sm space-y-2">
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">প্ল্যাটফর্ম</span>
              <span className="font-semibold text-[#0A0E17]">
                {ebookConfig.brand.name} ({ebookConfig.brand.banglaName})
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">প্যাকেজ</span>
              <span className="font-semibold text-[#0A0E17] text-right">{submittedOrder.packageTitle}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">সর্বমোট পরিশোধ</span>
              <span className="font-bold text-[#0B193C] tabular-nums">
                ৳{toBengaliDigits(submittedOrder.total)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSubmittedOrder(null);
              setTrxId('');
              setSubmitError(null);
            }}
            className="mt-7 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#0A0E17] px-7 py-3 text-sm font-semibold text-white hover:bg-[#0B193C] transition-colors cursor-pointer"
          >
            আরেকটি অর্ডার করুন
          </button>
        </div>
      </section>
    );
  }

  const methodList: PaymentMethod[] = ['bkash', 'nagad'];

  return (
    <section id="order" className="px-4 sm:px-10 lg:px-14 py-14 lg:py-20">
      <div className="mx-auto max-w-5xl rounded-[34px] bg-white p-5 sm:p-10 lg:p-12 shadow-[0_20px_54px_rgba(11,25,60,0.08)]">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#D97706]">
            {ebookConfig.brand.name} · INSTANT CHECKOUT
          </p>
          <h2
            className="mt-2 text-2xl sm:text-3xl font-bold text-[#0A0E17]"
            style={{ textWrap: 'balance' }}
          >
            {ebookConfig.order.heading}
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            {ebookConfig.order.subheading}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-8">
          {/* Hidden Honeypot Input (must remain empty) */}
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="order-website">Website</label>
            <input
              id="order-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          {/* 1. Package Selector (2 cards) */}
          <div>
            <p className="text-sm font-bold text-[#0A0E17] mb-3">
              ১. আপনার পছন্দের প্যাকেজ নির্বাচন করুন
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ebookConfig.order.packages.map((pkg) => {
                const isSelected = pkg.id === activePackage.id;
                return (
                  <label
                    key={pkg.id}
                    className={`relative flex flex-col justify-between rounded-2xl p-4 cursor-pointer transition-all duration-150 border ${
                      isSelected
                        ? 'border-[#0A0E17] bg-[#FFFDF7] ring-2 ring-[#0A0E17]'
                        : 'border-slate-200 bg-white hover:border-[#FDAC09]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="package"
                      value={pkg.id}
                      checked={isSelected}
                      onChange={() => handlePackageChange(pkg)}
                      className="sr-only"
                    />

                    <div>
                      <div className="flex items-start gap-3">
                        <img
                          src={pkg.image}
                          alt={pkg.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-16 w-11 shrink-0 rounded-lg object-cover bg-[#0B193C] shadow-xs"
                        />
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-bold text-[#0A0E17] leading-snug">
                            {pkg.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {pkg.subtitle}
                          </p>
                        </div>
                      </div>

                      <ul className="mt-3 space-y-1 text-xs text-slate-600">
                        {pkg.features.map((feat) => (
                          <li key={feat} className="flex items-center gap-1.5">
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#D97706]" aria-hidden="true" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex items-baseline gap-2 tabular-nums">
                        <span className="text-lg font-bold text-[#0A0E17]">
                          {pkg.priceBn}
                        </span>
                      </div>
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                          isSelected
                            ? 'border-[#0A0E17] bg-[#0A0E17] text-[#FDAC09]'
                            : 'border-slate-300'
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3" aria-hidden="true" />}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 2. Billing & Payment Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left: Billing + Payment Instructions */}
            <div className="lg:col-span-7 space-y-6">
              <div>
                <p className="text-sm font-bold text-[#0A0E17] mb-3">
                  ২. আপনার ডেলিভারি তথ্য দিন
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="order-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      আপনার নাম <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="order-name"
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      placeholder="যেমন: মো: রাফিউজ্জামান"
                      className={`w-full min-h-[44px] rounded-xl border bg-[#FAFBFC] px-4 py-2.5 text-sm text-[#0A0E17] focus:bg-white focus:outline-none ${
                        errors.name ? 'border-red-500' : 'border-slate-200 focus:border-[#0A0E17]'
                      }`}
                    />
                    {errors.name && <p className="mt-1 text-xs font-medium text-red-600">{errors.name}</p>}
                  </div>

                  <div>
                    <label htmlFor="order-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      মোবাইল নম্বর <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="order-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                      }}
                      placeholder="017XXXXXXXX"
                      className={`w-full min-h-[44px] rounded-xl border bg-[#FAFBFC] px-4 py-2.5 text-sm text-[#0A0E17] focus:bg-white focus:outline-none ${
                        errors.phone ? 'border-red-500' : 'border-slate-200 focus:border-[#0A0E17]'
                      }`}
                    />
                    {errors.phone && <p className="mt-1 text-xs font-medium text-red-600">{errors.phone}</p>}
                  </div>

                  <div>
                    <label htmlFor="order-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      ইমেইল (PDF ডেলিভারির জন্য) <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="order-email"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                      }}
                      placeholder="name@example.com"
                      className={`w-full min-h-[44px] rounded-xl border bg-[#FAFBFC] px-4 py-2.5 text-sm text-[#0A0E17] focus:bg-white focus:outline-none ${
                        errors.email ? 'border-red-500' : 'border-slate-200 focus:border-[#0A0E17]'
                      }`}
                    />
                    {errors.email && <p className="mt-1 text-xs font-medium text-red-600">{errors.email}</p>}
                  </div>

                  <div>
                    <label htmlFor="order-whatsapp" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      WhatsApp নম্বর (ঐচ্ছিক)
                    </label>
                    <input
                      id="order-whatsapp"
                      type="tel"
                      value={whatsapp}
                      onChange={(e) => {
                        setWhatsapp(e.target.value);
                        if (errors.whatsapp) setErrors((prev) => ({ ...prev, whatsapp: undefined }));
                      }}
                      placeholder="017XXXXXXXX"
                      className={`w-full min-h-[44px] rounded-xl border bg-[#FAFBFC] px-4 py-2.5 text-sm text-[#0A0E17] focus:bg-white focus:outline-none ${
                        errors.whatsapp ? 'border-red-500' : 'border-slate-200 focus:border-[#0A0E17]'
                      }`}
                    />
                    {errors.whatsapp && <p className="mt-1 text-xs font-medium text-red-600">{errors.whatsapp}</p>}
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="order-city" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      শহর / জেলা (ঐচ্ছিক)
                    </label>
                    <input
                      id="order-city"
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="যেমন: ঢাকা, চট্টগ্রাম, সিলেট"
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-[#FAFBFC] px-4 py-2.5 text-sm text-[#0A0E17] focus:border-[#0A0E17] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Payment Section */}
              <div className="rounded-[24px] bg-[#F5F7FA] p-4 sm:p-6 space-y-4">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#0A0E17]">
                    ৩. {paymentCfg.heading}
                  </h3>
                  <p className="mt-1 text-xs sm:text-[13px] leading-relaxed text-slate-600">
                    {paymentCfg.subtext}
                  </p>
                </div>

                {/* Live Highlighted Amount Box */}
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#0A0E17] px-4 py-3 text-white shadow-sm">
                  <span className="text-xs sm:text-sm font-medium text-slate-200">
                    {paymentCfg.amountLabel}
                  </span>
                  <span className="font-display text-lg sm:text-xl font-extrabold text-[#FDAC09] tabular-nums">
                    {formattedTotalBn}
                  </span>
                </div>

                {/* Two Selectable Payment Method Cards (bKash & Nagad) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {methodList.map((methodKey) => {
                    const method = ebookConfig.order.paymentMethods[methodKey];
                    const isSelected = paymentMethod === methodKey;
                    const isCopied = copiedMethod === methodKey;

                    return (
                      <div
                        key={methodKey}
                        role="button"
                        tabIndex={0}
                        aria-pressed={isSelected}
                        onClick={() => handleSelectMethod(methodKey)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectMethod(methodKey);
                          }
                        }}
                        className={`relative rounded-2xl bg-white p-3.5 sm:p-4 text-left transition-all duration-150 cursor-pointer border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0E17] ${
                          isSelected
                            ? 'border-[#0A0E17] ring-2 ring-[#0A0E17] shadow-[0_12px_28px_rgba(10,14,23,0.10)]'
                            : 'border-slate-200 hover:border-[#FDAC09]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {methodKey === 'bkash' ? <BkashBadgeIcon /> : <NagadBadgeIcon />}
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-bold text-[#0A0E17] truncate">
                                {method.name}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                Send Money
                              </p>
                            </div>
                          </div>

                          <span
                            aria-hidden="true"
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                              isSelected
                                ? 'border-[#0A0E17] bg-[#0A0E17] text-[#FDAC09]'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {isSelected && <Check className="h-3 w-3" />}
                          </span>
                        </div>

                        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                          <span className="font-display text-base sm:text-[17px] font-extrabold tracking-tight text-[#0A0E17] tabular-nums">
                            {method.number}
                          </span>

                          <div className="relative shrink-0">
                            <button
                              type="button"
                              onClick={(e) => handleCopyNumber(e, methodKey, method.number)}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-[#0A0E17] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0B193C] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Copy className="h-3 w-3" aria-hidden="true" />
                              <span>{paymentCfg.copyButtonLabel}</span>
                            </button>

                            {isCopied && (
                              <span
                                role="status"
                                className="absolute -top-8 right-0 rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white shadow-md whitespace-nowrap"
                              >
                                {paymentCfg.copiedToastText}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Step-by-Step Instructions (Compact Accordion on Mobile, Always Open on Desktop) */}
                <div className="rounded-2xl bg-white p-4 shadow-[0_6px_18px_rgba(15,23,42,0.04)]">
                  <button
                    type="button"
                    onClick={() => setMobileStepsOpen((prev) => !prev)}
                    aria-expanded={mobileStepsOpen}
                    className="flex sm:hidden min-h-[40px] w-full items-center justify-between gap-2 text-left text-xs font-bold text-[#0A0E17] cursor-pointer"
                  >
                    <span>
                      {selectedMethodCfg.shortName} {paymentCfg.stepsHeading} (৪টি ধাপ)
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${
                        mobileStepsOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  <p className="hidden sm:block text-xs font-bold text-[#0A0E17] mb-2.5">
                    {selectedMethodCfg.shortName} {paymentCfg.stepsHeading}:
                  </p>

                  <AnimatePresence initial={false} mode="wait">
                    <motion.div
                      key={paymentMethod}
                      initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className={`${mobileStepsOpen ? 'block mt-2.5 sm:mt-0' : 'hidden sm:block'}`}
                    >
                      <ol className="space-y-2 text-xs leading-relaxed text-slate-600">
                        {selectedMethodCfg.steps.map((step, idx) => (
                          <li key={step} className="flex items-start gap-2.5">
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0A0E17] text-[10px] font-bold text-[#FDAC09] tabular-nums mt-0.5">
                              {toBengaliDigits(idx + 1)}
                            </span>
                            <span>{step.replace('{amount}', formattedTotalBn)}</span>
                          </li>
                        ))}
                      </ol>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Important Notes Card */}
                <div className="rounded-2xl border border-[#FDAC09]/40 bg-[#FFFBEB] p-3.5 sm:p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0A0E17] mb-2">
                    <Info className="h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
                    <span>{paymentCfg.importantNotesTitle}</span>
                  </div>
                  <ul className="space-y-1 text-xs leading-relaxed text-slate-700 pl-6 list-disc">
                    {paymentCfg.importantNotes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                </div>

                {/* Sender Number & TrxID Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <label
                      htmlFor="sender-number"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      {paymentCfg.fields.senderNumberLabel} <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="sender-number"
                      name="senderNumber"
                      type="tel"
                      inputMode="tel"
                      autoComplete="off"
                      maxLength={18}
                      value={senderNumber}
                      onChange={(e) => {
                        setSenderNumber(e.target.value);
                        if (errors.senderNumber) {
                          setErrors((prev) => ({ ...prev, senderNumber: undefined }));
                        }
                      }}
                      placeholder={paymentCfg.fields.senderNumberPlaceholder}
                      className={`w-full min-h-[44px] rounded-xl border bg-white px-4 py-2.5 text-sm text-[#0A0E17] focus:outline-none ${
                        errors.senderNumber
                          ? 'border-red-500 focus:border-red-600'
                          : 'border-slate-200 focus:border-[#0A0E17]'
                      }`}
                    />
                    {errors.senderNumber && (
                      <p className="mt-1 text-xs font-medium text-red-600">
                        {errors.senderNumber}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="trx-id"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      {paymentCfg.fields.trxIdLabel} <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="trx-id"
                      type="text"
                      value={trxId}
                      onChange={(e) => {
                        setTrxId(e.target.value);
                        if (errors.trxId) {
                          setErrors((prev) => ({ ...prev, trxId: undefined }));
                        }
                      }}
                      placeholder={paymentCfg.fields.trxIdPlaceholder}
                      className={`w-full min-h-[44px] rounded-xl border bg-white px-4 py-2.5 text-sm font-display uppercase text-[#0A0E17] focus:outline-none ${
                        errors.trxId
                          ? 'border-red-500 focus:border-red-600'
                          : 'border-slate-200 focus:border-[#0A0E17]'
                      }`}
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      {paymentCfg.fields.trxIdHelper}
                    </p>
                    {errors.trxId && (
                      <p className="mt-1 text-xs font-medium text-red-600">
                        {errors.trxId}
                      </p>
                    )}
                  </div>
                </div>

                {/* Optional Unchecked Public Show Consent */}
                <label className="flex items-start gap-2.5 rounded-xl bg-white p-3 text-xs text-slate-700 border border-slate-200/80 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showPublic}
                    onChange={(e) => setShowPublic(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded accent-[#0A0E17] cursor-pointer"
                  />
                  <span>আমার নাম ও শহর অন্যদের দেখানোর অনুমতি দিচ্ছি</span>
                </label>

                {/* Trust Line + WhatsApp Support Button */}
                <div className="pt-2 border-t border-slate-200/80 space-y-2.5">
                  <p className="text-xs leading-relaxed text-slate-600">
                    🔒 {paymentCfg.trustLineTemplate.replace('{time}', paymentCfg.deliveryTime)}
                  </p>

                  <a
                    href={supportWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0A0E17] shadow-2xs hover:bg-[#0A0E17] hover:text-white transition-colors"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
                    <span>
                      {paymentCfg.supportLabel} {paymentCfg.supportWhatsappDisplay}
                    </span>
                  </a>
                </div>
              </div>
            </div>

            {/* Right: Order Bump + Order Summary Table + Submit */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                {/* Order Bump Checkbox */}
                <label className="flex items-start gap-3 rounded-2xl border-2 border-dashed border-[#FDAC09] bg-[#FFFBEB] p-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={orderBumpAdded}
                    onChange={(e) => setOrderBumpAdded(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded accent-[#0A0E17] cursor-pointer"
                  />
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0A0E17]">
                      <Sparkles className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
                      <span>{ebookConfig.order.orderBump.label}</span>
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {ebookConfig.order.orderBump.description}
                    </p>
                  </div>
                </label>

                {/* Order Summary Table */}
                <div className="rounded-2xl bg-[#F5F7FA] p-5">
                  <h3 className="text-sm font-bold text-[#0A0E17] pb-3 border-b border-slate-200/80">
                    {ebookConfig.brand.name} — অর্ডার সামারি
                  </h3>

                  <table className="w-full text-sm mt-3">
                    <tbody className="divide-y divide-slate-200/60">
                      <tr>
                        <td className="py-2.5 text-slate-600">{activePackage.shortTitle}</td>
                        <td className="py-2.5 text-right font-semibold text-[#0A0E17] tabular-nums">
                          ৳{toBengaliDigits(activePackage.price)}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 text-slate-600">সাবটোটাল</td>
                        <td className="py-2.5 text-right font-semibold text-[#0A0E17] tabular-nums">
                          ৳{toBengaliDigits(activePackage.price)}
                        </td>
                      </tr>
                      {orderBumpAdded && (
                        <tr>
                          <td className="py-2.5 text-slate-600">বোনাস টেমপ্লেট (অ্যাড-অন)</td>
                          <td className="py-2.5 text-right font-semibold text-[#0B193C] tabular-nums">
                            ৳{toBengaliDigits(bumpPrice)}
                          </td>
                        </tr>
                      )}
                      <tr>
                        <td className="py-2.5 text-slate-600">ডেলিভারি (ডিজিটাল PDF)</td>
                        <td className="py-2.5 text-right font-semibold text-emerald-700 tabular-nums">
                          ফ্রি (৳০)
                        </td>
                      </tr>
                      <tr>
                        <td className="pt-3 font-bold text-[#0A0E17]">সর্বমোট</td>
                        <td className="pt-3 text-right text-lg font-extrabold text-[#0A0E17] tabular-nums">
                          ৳{toBengaliDigits(totalAmount)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-3">
                {submitError && (
                  <div
                    role="alert"
                    className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700 space-y-2"
                  >
                    <div className="flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" aria-hidden="true" />
                      <p className="leading-relaxed">{submitError}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void submitOrderRequest()}
                      disabled={isSubmitting}
                      className="inline-flex min-h-[36px] items-center rounded-full bg-red-600 px-4 py-1.5 text-[11px] font-semibold text-white hover:bg-red-700 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      পুনরায় চেষ্টা করুন
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#0A0E17] py-4 px-6 text-base font-bold text-white shadow-[0_16px_34px_rgba(10,14,23,0.25)] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#0B193C] disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0 cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDAC09]"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>অর্ডার পাঠানো হচ্ছে...</span>
                    </>
                  ) : (
                    <span>অর্ডার করুন ৳{toBengaliDigits(totalAmount)}</span>
                  )}
                </button>

                <div className="flex items-center justify-center gap-4 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Lock className="h-3 w-3" aria-hidden="true" /> {ebookConfig.brand.name} নিরাপদ চেকআউট
                  </span>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
