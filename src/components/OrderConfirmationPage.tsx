import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Check,
  Clock,
  Copy,
  Download,
  FileText,
  Layers,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ebookConfig, toBengaliDigits } from '../config/ebookConfig';
import type { ConfirmedOrderData, OrderStatusCode } from '../types/order';

interface OrderConfirmationPageProps {
  order: ConfirmedOrderData;
  onOrderUpdated?: (updatedOrder: ConfirmedOrderData) => void;
  onReturnHome: () => void;
}

type TrackerStepState = 'completed' | 'active' | 'pending' | 'rejected';

export function OrderConfirmationPage({
  order,
  onOrderUpdated,
  onReturnHome,
}: OrderConfirmationPageProps) {
  const [copiedOrderId, setCopiedOrderId] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const onOrderUpdatedRef = useRef(onOrderUpdated);
  onOrderUpdatedRef.current = onOrderUpdated;
  const isFetchingRef = useRef(false);

  const currentOrderStatus: OrderStatusCode = order.orderStatus ?? 'PENDING';
  const isPaymentVerified = order.paymentStatus === 'VERIFIED';
  const isRejected =
    currentOrderStatus === 'REJECTED' || order.paymentStatus === 'REJECTED';
  const isDelivered = currentOrderStatus === 'DELIVERED';
  const isProcessing = currentOrderStatus === 'PROCESSING';

  const fetchLatestOrderStatus = useCallback(async () => {
    if (!order.trackingToken || !order.orderId || isFetchingRef.current) return;
    isFetchingRef.current = true;
    setIsRefreshing(true);
    try {
      const response = await fetch(
        `/api/order-status?orderId=${encodeURIComponent(order.orderId)}&token=${encodeURIComponent(order.trackingToken)}`,
        { cache: 'no-store' },
      );
      if (!response.ok) return;
      const payload = (await response.json()) as {
        ok?: boolean;
        order?: ConfirmedOrderData;
      };
      if (payload?.ok && payload.order && onOrderUpdatedRef.current) {
        onOrderUpdatedRef.current(payload.order);
      }
    } catch {
      // Ignore transient polling failures
    } finally {
      isFetchingRef.current = false;
      setIsRefreshing(false);
    }
  }, [order.orderId, order.trackingToken]);

  useEffect(() => {
    if (!order.trackingToken) return;
    void fetchLatestOrderStatus();

    if (isDelivered || isRejected) return;

    const intervalId = window.setInterval(() => {
      void fetchLatestOrderStatus();
    }, 20000);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void fetchLatestOrderStatus();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [order.trackingToken, isDelivered, isRejected, fetchLatestOrderStatus]);

  const handleCopyOrderId = async () => {
    try {
      await navigator.clipboard.writeText(order.orderId);
      setCopiedOrderId(true);
      window.setTimeout(() => setCopiedOrderId(false), 2200);
    } catch {
      setCopiedOrderId(false);
    }
  };

  const whatsappSupportUrl = `https://wa.me/${ebookConfig.contact.whatsappNumber}?text=${encodeURIComponent(
    `আসসালামু আলাইকুম ${ebookConfig.brand.name}, আমার অর্ডার আইডি ${order.orderId} (${order.product}) — পেমেন্ট যাচাই ও ডেলিভারি সম্পর্কে সহায়তা প্রয়োজন।`,
  )}`;

  const formattedOrderDate = (() => {
    try {
      return new Intl.DateTimeFormat('bn-BD', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(order.createdAt));
    } catch {
      return '';
    }
  })();

  const trackerSteps: Array<{
    stepNumber: string;
    label: string;
    description: string;
    state: TrackerStepState;
  }> = [
    {
      stepNumber: '১',
      label: 'Step 1 — অর্ডার গ্রহণ করা হয়েছে',
      description: 'আপনার অর্ডার সফলভাবে আমাদের সিস্টেমে জমা হয়েছে।',
      state: 'completed',
    },
    {
      stepNumber: '২',
      label: isRejected
        ? 'Step 2 — অর্ডার বাতিল হয়েছে'
        : isPaymentVerified || isDelivered
          ? 'Step 2 — পেমেন্ট যাচাই সম্পন্ন'
          : isProcessing
            ? 'Step 2 — অর্ডার প্রসেসিং চলছে (পেমেন্ট যাচাইাধীন)'
            : 'Step 2 — পেমেন্ট যাচাই চলছে',
      description: isRejected
        ? 'পেমেন্ট যাচাইয়ে সমস্যা হওয়ায় অর্ডারটি বাতিল করা হয়েছে। অনুগ্রহ করে WhatsApp-এ যোগাযোগ করুন।'
        : isPaymentVerified || isDelivered
          ? 'আপনার পেমেন্ট সফলভাবে যাচাই ও নিশ্চিত করা হয়েছে।'
          : isProcessing
            ? 'আপনার অর্ডারটি প্রসেসিং ধাপে রয়েছে এবং পেমেন্ট যাচাই প্রক্রিয়া চলমান আছে।'
            : 'আপনার দেওয়া Transaction ID ও পেমেন্টের তথ্য যাচাই করা হচ্ছে।',
      state: isRejected
        ? 'rejected'
        : isPaymentVerified || isDelivered
          ? 'completed'
          : 'active',
    },
    {
      stepNumber: '৩',
      label: isDelivered
        ? 'Step 3 — ডিজিটাল পণ্য ডেলিভারি সম্পন্ন'
        : isProcessing && isPaymentVerified
          ? 'Step 3 — ডেলিভারির জন্য প্রস্তুত হচ্ছে'
          : 'Step 3 — ডিজিটাল পণ্য ডেলিভারি',
      description: isDelivered
        ? 'আপনার Ebook ও Bonus Files ইমেইল এবং WhatsApp-এ পাঠানো হয়েছে।'
        : isProcessing && isPaymentVerified
          ? 'পেমেন্ট নিশ্চিত হয়েছে। খুব দ্রুত আপনার ইমেইল ও WhatsApp-এ Ebook ও Bonus Files পাঠানো হবে।'
          : 'পেমেন্ট নিশ্চিত হওয়ার পর Ebook ও Bonus Files-এর ডাউনলোড লিংক পাঠানো হবে।',
      state: isDelivered
        ? 'completed'
        : isProcessing && isPaymentVerified
          ? 'active'
          : 'pending',
    },
  ];

  const heroHeading = isDelivered
    ? '🎉 অভিনন্দন! আপনার অর্ডার ডেলিভারি সম্পন্ন হয়েছে।'
    : isRejected
      ? 'অর্ডারটি বাতিল (Rejected) করা হয়েছে।'
      : isProcessing && isPaymentVerified
        ? '🎉 পেমেন্ট যাচাই সম্পন্ন! আপনার অর্ডার প্রসেসিং চলছে।'
        : isProcessing
          ? '⏳ আপনার অর্ডারটি প্রসেসিং পর্যায়ে রয়েছে।'
          : '🎉 অভিনন্দন! আপনার অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে।';

  const heroSubMessage = isDelivered
    ? 'আপনার প্রদত্ত ইমেইল ও WhatsApp চেক করুন। Ebook ও Bonus Files-এর ডেলিভারি সম্পন্ন হিসেবে চিহ্নিত হয়েছে।'
    : isRejected
      ? 'দুঃখিত, আপনার পেমেন্ট যাচাই করা সম্ভব হয়নি। আপনি টাকা পাঠিয়ে থাকলে অনুগ্রহ করে WhatsApp Support-এ TrxID সহ যোগাযোগ করুন।'
      : isProcessing && isPaymentVerified
        ? 'আপনার পেমেন্ট সফলভাবে কনফার্ম করা হয়েছে। খুব দ্রুত আপনার ইমেইল ও WhatsApp-এ Ebook ও Bonus Files পাঠানো হবে।'
        : isProcessing
          ? 'আমাদের টিম আপনার অর্ডারটি প্রসেস করছে এবং প্রদত্ত Transaction ID যাচাই করছে।'
          : 'আপনার পেমেন্টের তথ্য বর্তমানে যাচাই করা হচ্ছে। যাচাই সম্পন্ন হলে আপনার Ebook এবং সঙ্গে থাকা Bonus Checklist ও Templates ডেলিভারি করা হবে।';

  const paymentStatusLabel = isRejected
    ? 'REJECTED'
    : isPaymentVerified
      ? 'VERIFIED'
      : 'Pending Verification';

  const orderRows = [
    { label: 'Product', value: order.product },
    { label: 'Edition', value: order.edition },
    { label: 'Format', value: order.format },
    { label: 'Included', value: order.included },
    {
      label: 'Package & Amount',
      value: `${order.packageTitle} · ৳${toBengaliDigits(order.total)}`,
    },
    { label: 'Payment Method', value: order.paymentMethodLabel },
    ...(order.maskedEmail
      ? [{ label: 'Delivery Email', value: order.maskedEmail }]
      : []),
    { label: 'Order ID', value: order.orderId, isMono: true },
  ];

  const instructions = [
    'আপনার অর্ডারের তথ্য সংরক্ষণ করে রাখুন।',
    isDelivered
      ? 'আপনার ইমেইল ইনবক্স (বা Spam/Promotions ফোল্ডার) ও WhatsApp চেক করুন।'
      : 'পেমেন্ট যাচাই সম্পন্ন হওয়া পর্যন্ত অপেক্ষা করুন।',
    'ডেলিভারি লিংক পাওয়ার পর Ebook ও Bonus Files ডাউনলোড করে নিন।',
  ];

  return (
    <section
      aria-labelledby="order-confirmation-heading"
      className="relative overflow-hidden px-4 sm:px-10 lg:px-14 pt-8 pb-16 sm:pt-12 sm:pb-20"
    >
      {/* Subtle Ambient Glow & Architectural Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(37,99,235,0.09),transparent_52%),radial-gradient(ellipse_at_top_right,rgba(124,58,237,0.09),transparent_52%),radial-gradient(ellipse_at_50%_20%,rgba(6,182,212,0.06),transparent_60%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-10 left-1/2 -translate-x-1/2 h-72 w-[min(780px,92%)] rounded-full bg-gradient-to-r from-[#2563EB]/10 via-[#06B6D4]/10 to-[#7C3AED]/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-5xl">
        {/* Top Hero Confirmation Header */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-3xl text-center"
        >
          {/* Animated Success Emblem */}
          <div className="relative mx-auto mb-6 flex h-24 w-24 items-center justify-center">
            {!shouldReduceMotion && (
              <motion.span
                aria-hidden="true"
                initial={{ opacity: 0.5, scale: 0.85 }}
                animate={{ opacity: [0.45, 0.15, 0.45], scale: [0.95, 1.14, 0.95] }}
                transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                className={`absolute inset-0 rounded-full ${
                  isRejected
                    ? 'bg-gradient-to-tr from-rose-500/25 via-amber-500/20 to-rose-500/25'
                    : 'bg-gradient-to-tr from-[#2563EB]/25 via-[#06B6D4]/25 to-[#7C3AED]/25'
                }`}
              />
            )}
            <span
              aria-hidden="true"
              className="absolute inset-2 rounded-full bg-white shadow-[0_12px_32px_rgba(11,25,60,0.12)]"
            />
            <div
              className={`relative flex h-16 w-16 items-center justify-center rounded-full text-white ${
                isRejected
                  ? 'bg-gradient-to-br from-rose-600 to-rose-500 shadow-[0_14px_28px_rgba(225,29,72,0.28)]'
                  : 'bg-gradient-to-br from-[#0B193C] via-[#2563EB] to-[#06B6D4] shadow-[0_14px_28px_rgba(37,99,235,0.32)]'
              }`}
            >
              {isRejected ? (
                <AlertCircle className="h-8 w-8" aria-hidden="true" />
              ) : (
                <svg
                  viewBox="0 0 36 36"
                  fill="none"
                  className="h-8 w-8"
                  aria-hidden="true"
                >
                  <motion.path
                    d="M9.5 18.5L15.5 24.5L27 12"
                    stroke="currentColor"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={shouldReduceMotion ? false : { pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 0.55, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                  />
                </svg>
              )}
            </div>
          </div>

          <p className="font-display text-xs font-semibold tracking-[0.14em] uppercase text-[#2563EB]">
            {ebookConfig.brand.name} · Order Confirmation
          </p>

          <h1
            id="order-confirmation-heading"
            className="mt-3 text-[1.65rem] sm:text-[2.25rem] lg:text-[2.5rem] font-bold leading-[1.2] tracking-tight text-[#0A0E17]"
            style={{ textWrap: 'balance' }}
          >
            {heroHeading}
          </h1>

          <div className="mt-5 space-y-2.5 text-sm sm:text-base leading-relaxed text-slate-600">
            <p className="font-semibold text-[#0B193C]">
              The Practical AI Handbook বেছে নেওয়ার জন্য আপনাকে আন্তরিক ধন্যবাদ।
            </p>
            <p>
              আপনার AI শেখার নতুন যাত্রায় PorteBoi-কে সঙ্গী করার জন্য আমরা আনন্দিত।
            </p>
            <p className="mx-auto max-w-2xl text-slate-500">{heroSubMessage}</p>
          </div>
        </motion.div>

        {/* Main 2-Column Content Grid */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column (7 cols): Premium Order Summary Card */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: shouldReduceMotion ? 0 : 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 rounded-[28px] bg-white p-6 sm:p-8 shadow-[0_18px_48px_rgba(11,25,60,0.07)] border border-slate-200/70"
          >
            {/* Card Header with Book Cover Thumb + Order ID Copy */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={ebookConfig.book.coverArtworkImage}
                  alt={order.product}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-16 w-11 shrink-0 rounded-lg object-cover bg-[#0B193C] shadow-sm"
                />
                <div className="min-w-0">
                  <p className="font-display text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
                    Order Details
                  </p>
                  <h2 className="mt-0.5 text-lg font-bold text-[#0A0E17] truncate">
                    {order.product}
                  </h2>
                  {formattedOrderDate && (
                    <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
                      {formattedOrderDate}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyOrderId}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#0A0E17] px-4 py-2 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#0B193C] active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]"
              >
                {copiedOrderId ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#06B6D4]" aria-hidden="true" />
                    <span>কপি হয়েছে ✓</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#06B6D4]" aria-hidden="true" />
                    <span className="font-display tabular-nums">{order.orderId}</span>
                  </>
                )}
              </button>
            </div>

            {/* Structured Order Specifications Table */}
            <dl className="mt-5 divide-y divide-slate-100 text-sm">
              {orderRows.map((row) => (
                <div
                  key={row.label}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 py-3.5"
                >
                  <dt className="text-xs sm:text-sm font-medium text-slate-500">
                    {row.label}
                  </dt>
                  <dd
                    className={`text-sm font-semibold text-[#0A0E17] sm:text-right break-words ${
                      row.isMono ? 'font-display tracking-wide text-[#0B193C] tabular-nums' : 'tabular-nums'
                    }`}
                  >
                    {row.value}
                  </dd>
                </div>
              ))}

              {/* Payment Status Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3.5">
                <dt className="text-xs sm:text-sm font-medium text-slate-500">
                  Payment Status
                </dt>
                <dd
                  className={`inline-flex items-center gap-2 text-sm font-bold ${
                    isRejected
                      ? 'text-rose-600'
                      : isPaymentVerified
                        ? 'text-emerald-600'
                        : 'text-[#7C3AED]'
                  }`}
                >
                  {isRejected ? (
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : isPaymentVerified ? (
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Clock className="h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
                  )}
                  <span>{paymentStatusLabel}</span>
                </dd>
              </div>

              {/* Order Status Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3.5 pb-1">
                <dt className="text-xs sm:text-sm font-medium text-slate-500">
                  Order Status
                </dt>
                <dd className="text-sm font-bold text-[#0B193C] font-display tracking-wide">
                  {currentOrderStatus}
                </dd>
              </div>
            </dl>

            {/* Subtle Verification Assurance Strip */}
            <div className="mt-6 flex items-start gap-3 rounded-2xl bg-[#F5F7FA] p-4 border border-slate-200/70">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#2563EB] mt-0.5" aria-hidden="true" />
              <p className="text-xs sm:text-[13px] leading-relaxed text-slate-600">
                {isDelivered ? (
                  'আপনার অর্ডার সফলভাবে ডেলিভারি সম্পন্ন হয়েছে। ডাউনলোড করতে সমস্যা হলে WhatsApp Support-এ মেসেজ করুন।'
                ) : isRejected ? (
                  'অর্ডারটি বাতিল হয়েছে। কোনো ভুল মনে হলে অনুগ্রহ করে আপনার TrxID ও Order ID সহ WhatsApp Support-এ যোগাযোগ করুন।'
                ) : (
                  <>
                    আমাদের টিম আপনার পেমেন্টের তথ্য যাচাই করছে। সাধারণত{' '}
                    <strong className="text-[#0B193C]">{ebookConfig.order.payment.deliveryTime}</strong> মধ্যেই আপনার প্রদত্ত ইমেইল ও WhatsApp-এ ডাউনলোড লিংক পৌঁছে যাবে।
                  </>
                )}
              </p>
            </div>
          </motion.div>

          {/* Right Column (5 cols): 3-Step Order Progress Tracker + Customer Instructions */}
          <div className="lg:col-span-5 space-y-6">
            {/* 3-Step Order Progress Tracker */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: shouldReduceMotion ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-[28px] bg-white p-6 sm:p-7 shadow-[0_18px_48px_rgba(11,25,60,0.07)] border border-slate-200/70"
            >
              <div className="flex items-center justify-between gap-3 mb-5">
                <div>
                  <p className="font-display text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7C3AED]">
                    Order Progress
                  </p>
                  <h2 className="mt-0.5 text-lg font-bold text-[#0A0E17]">
                    অর্ডার ট্র্যাকার
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  {order.trackingToken && (
                    <button
                      type="button"
                      onClick={() => void fetchLatestOrderStatus()}
                      disabled={isRefreshing}
                      aria-label="অর্ডার স্ট্যাটাস রিফ্রেশ করুন"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-[#FAFBFC] text-slate-600 transition-colors hover:border-[#2563EB] hover:text-[#2563EB] cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  )}
                  <Layers className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
                </div>
              </div>

              <ol className="relative space-y-4">
                {trackerSteps.map((step, index) => {
                  const isCompleted = step.state === 'completed';
                  const isActive = step.state === 'active';
                  const isStepRejected = step.state === 'rejected';
                  const hasNext = index < trackerSteps.length - 1;

                  return (
                    <li key={step.label} className="relative flex items-start gap-3.5">
                      {hasNext && (
                        <span
                          aria-hidden="true"
                          className={`absolute left-[15px] top-9 bottom-[-16px] w-[2px] ${
                            isCompleted
                              ? 'bg-gradient-to-b from-[#06B6D4] to-[#2563EB]'
                              : isStepRejected
                                ? 'bg-rose-200'
                                : 'bg-slate-200'
                          }`}
                        />
                      )}

                      <span
                        aria-hidden="true"
                        className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                          isCompleted
                            ? 'bg-[#0B193C] text-[#06B6D4] shadow-sm'
                            : isStepRejected
                              ? 'bg-rose-600 text-white shadow-sm ring-4 ring-rose-500/15'
                              : isActive
                                ? 'bg-gradient-to-br from-[#2563EB] to-[#7C3AED] text-white shadow-[0_8px_20px_rgba(37,99,235,0.32)] ring-4 ring-[#2563EB]/15'
                                : 'border border-slate-200 bg-[#FAFBFC] text-slate-400'
                        }`}
                      >
                        {isCompleted ? (
                          <Check className="h-4 w-4" />
                        ) : isStepRejected ? (
                          <AlertCircle className="h-4 w-4" />
                        ) : isActive ? (
                          <Clock className="h-4 w-4" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                      </span>

                      <div
                        className={`flex-1 rounded-2xl p-3.5 transition-colors ${
                          isStepRejected
                            ? 'bg-rose-50/80 border border-rose-200'
                            : isActive
                              ? 'bg-gradient-to-br from-[#2563EB]/[0.06] via-[#06B6D4]/[0.04] to-[#7C3AED]/[0.06] border border-[#2563EB]/25'
                              : isCompleted
                                ? 'bg-[#F5F7FA] border border-slate-200/60'
                                : 'bg-[#FAFBFC] border border-slate-100 opacity-75'
                        }`}
                      >
                        <h3
                          className={`text-xs sm:text-[13px] font-bold ${
                            isStepRejected
                              ? 'text-rose-800'
                              : isActive
                                ? 'text-[#0B193C]'
                                : isCompleted
                                  ? 'text-[#0A0E17]'
                                  : 'text-slate-500'
                          }`}
                        >
                          {step.label}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-500">
                          {step.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </motion.div>

            {/* Customer Instructions Card */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: shouldReduceMotion ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-[28px] bg-[#0B193C] p-6 sm:p-7 text-white shadow-[0_18px_48px_rgba(11,25,60,0.18)]"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-[#06B6D4]">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 className="text-base sm:text-lg font-bold tracking-wide">
                  এখন আপনার করণীয়
                </h2>
              </div>

              <ul className="mt-4 space-y-3">
                {instructions.map((text, idx) => (
                  <li key={text} className="flex items-start gap-3 text-xs sm:text-sm leading-relaxed text-slate-200">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#06B6D4] text-[10px] font-bold text-white tabular-nums mt-0.5">
                      {toBengaliDigits(idx + 1)}
                    </span>
                    <span>{text}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-5 pt-4 border-t border-white/10 flex items-center gap-2 text-xs text-slate-300">
                <FileText className="h-3.5 w-3.5 shrink-0 text-[#06B6D4]" aria-hidden="true" />
                <span>অর্ডার আইডি {order.orderId} ভবিষ্যৎ সহায়তার জন্য সংরক্ষণ করুন।</span>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Bottom Action Buttons */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: shouldReduceMotion ? 0 : 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="mt-10 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 sm:gap-4"
        >
          <a
            href={whatsappSupportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full border border-[#0B193C]/15 bg-white px-7 py-3.5 text-sm font-semibold text-[#0B193C] shadow-[0_10px_28px_rgba(11,25,60,0.06)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#2563EB] hover:text-[#2563EB] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]"
          >
            <MessageCircle className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
            <span>WhatsApp Support</span>
          </a>

          <button
            type="button"
            onClick={onReturnHome}
            className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full bg-[#0A0E17] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(10,14,23,0.22)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0B193C] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>হোমপেজে ফিরে যান</span>
          </button>
        </motion.div>

        <p className="mt-6 text-center text-xs text-slate-400">
          {ebookConfig.brand.name} · নিরাপদ ডিজিটাল ডেলিভারি সিস্টেম
        </p>
      </div>
    </section>
  );
}
