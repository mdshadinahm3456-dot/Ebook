import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { ebookConfig, type PackageOption } from './config/ebookConfig';
import type { ConfirmedOrderData } from './types/order';
import { TopBar } from './components/TopBar';
import { HeroSection } from './components/HeroSection';
import { WhatsInsideSection } from './components/WhatsInsideSection';
import { BigBenefitSection } from './components/BigBenefitSection';
import { ReviewsSection } from './components/ReviewsSection';
import { DevicePreviewSection } from './components/DevicePreviewSection';
import { HowToGetAndAuthorSection } from './components/HowToGetAndAuthorSection';
import { FaqAndCtaSection } from './components/FaqAndCtaSection';
import { OrderFormSection } from './components/OrderFormSection';
import { OrderConfirmationPage } from './components/OrderConfirmationPage';
import { Footer } from './components/Footer';
import { PageLoader } from './components/PageLoader';
import { RecentOrderPopup } from './components/RecentOrderPopup';
import { trackInitiateCheckout, trackPageView } from './utils/pixel';

const CONFIRMED_ORDER_STORAGE_KEY = 'porteboi_confirmed_order_v1';
const CONFIRMED_ORDER_TTL_MS = 24 * 60 * 60 * 1000;

const VALID_PAYMENT_STATUSES = new Set([
  'Pending Verification',
  'PENDING',
  'VERIFIED',
  'REJECTED',
]);

function readSavedConfirmedOrder(): ConfirmedOrderData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONFIRMED_ORDER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      expiresAt?: number;
      order?: ConfirmedOrderData;
    };
    if (
      !parsed?.order ||
      typeof parsed.expiresAt !== 'number' ||
      Date.now() > parsed.expiresAt
    ) {
      window.localStorage.removeItem(CONFIRMED_ORDER_STORAGE_KEY);
      return null;
    }
    const o = parsed.order;
    if (
      !o.orderId ||
      !o.orderId.startsWith('PB-') ||
      !VALID_PAYMENT_STATUSES.has(o.paymentStatus)
    ) {
      window.localStorage.removeItem(CONFIRMED_ORDER_STORAGE_KEY);
      return null;
    }
    return o;
  } catch {
    return null;
  }
}

export default function App() {
  const [selectedPackageId, setSelectedPackageId] =
    useState<PackageOption['id']>('ebook-only');
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrderData | null>(
    () => readSavedConfirmedOrder(),
  );

  const activePackage =
    ebookConfig.order.packages.find((p) => p.id === selectedPackageId) ??
    ebookConfig.order.packages[0];

  useEffect(() => {
    trackPageView();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    const hasOrderParam = url.searchParams.has('order');

    if (confirmedOrder) {
      if (url.searchParams.get('order') !== confirmedOrder.orderId) {
        url.searchParams.set('order', confirmedOrder.orderId);
        window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
      }
    } else if (hasOrderParam) {
      url.searchParams.delete('order');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    }
  }, [confirmedOrder]);

  const handleOrderConfirmed = (order: ConfirmedOrderData) => {
    try {
      window.localStorage.setItem(
        CONFIRMED_ORDER_STORAGE_KEY,
        JSON.stringify({
          expiresAt: Date.now() + CONFIRMED_ORDER_TTL_MS,
          order,
        }),
      );
    } catch {
      // Ignore storage quota errors cleanly
    }

    setConfirmedOrder(order);

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  const handleOrderUpdated = useCallback((updatedOrder: ConfirmedOrderData) => {
    setConfirmedOrder((prev) => {
      if (
        prev &&
        prev.orderId === updatedOrder.orderId &&
        prev.orderStatus === updatedOrder.orderStatus &&
        prev.paymentStatus === updatedOrder.paymentStatus &&
        prev.deliveryStatus === updatedOrder.deliveryStatus &&
        prev.statusUpdatedAt === updatedOrder.statusUpdatedAt
      ) {
        return prev;
      }

      const merged: ConfirmedOrderData = {
        ...(prev ?? {}),
        ...updatedOrder,
        trackingToken: updatedOrder.trackingToken ?? prev?.trackingToken,
        maskedEmail: updatedOrder.maskedEmail ?? prev?.maskedEmail,
      };
      try {
        window.localStorage.setItem(
          CONFIRMED_ORDER_STORAGE_KEY,
          JSON.stringify({
            expiresAt: Date.now() + CONFIRMED_ORDER_TTL_MS,
            order: merged,
          }),
        );
      } catch {
        // Ignore storage quota errors cleanly
      }
      return merged;
    });
  }, []);

  const handleReturnHome = () => {
    try {
      window.localStorage.removeItem(CONFIRMED_ORDER_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }

    setConfirmedOrder(null);

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  const scrollToOrder = () => {
    const pkg = activePackage;

    trackInitiateCheckout({
      packageId: pkg.id,
      packageName: pkg.title,
      value: pkg.price,
    });

    const el = document.getElementById('order');
    if (el) {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const whatsappUrl = `https://wa.me/${ebookConfig.contact.whatsappNumber}?text=${encodeURIComponent(
    `আসসালামু আলাইকুম ${ebookConfig.brand.name}, আমি ${ebookConfig.book.title} বইটি সম্পর্কে জানতে চাই।`,
  )}`;

  return (
    <div
      id="top"
      className={`min-h-screen bg-[#EDF0F4] py-4 px-3 sm:py-8 sm:px-6 lg:px-10 overflow-x-clip ${
        confirmedOrder ? 'pb-10 md:pb-12' : 'pb-28 md:pb-12'
      }`}
    >
      <PageLoader />

      {/* Main Centered Off-White Container (~40px rounded corners + very soft shadow) */}
      <div className="relative mx-auto max-w-[1240px] rounded-[36px] sm:rounded-[44px] bg-[#FAFBFC] shadow-[0_30px_90px_rgba(11,25,60,0.08)]">
        <TopBar
          selectedCount={1}
          onOrderClick={scrollToOrder}
          isConfirmationView={Boolean(confirmedOrder)}
          onReturnHome={handleReturnHome}
        />

        <main>
          {confirmedOrder ? (
            <OrderConfirmationPage
              order={confirmedOrder}
              onOrderUpdated={handleOrderUpdated}
              onReturnHome={handleReturnHome}
            />
          ) : (
            <>
              <HeroSection onOrderClick={scrollToOrder} activePackage={activePackage} />
              <WhatsInsideSection onSelectChapter={scrollToOrder} />
              <BigBenefitSection onOrderClick={scrollToOrder} />
              <ReviewsSection onOrderClick={scrollToOrder} />
              <DevicePreviewSection />
              <HowToGetAndAuthorSection />
              <FaqAndCtaSection onOrderClick={scrollToOrder} />
              <OrderFormSection
                selectedPackageId={selectedPackageId}
                onSelectPackage={setSelectedPackageId}
                onOrderConfirmed={handleOrderConfirmed}
              />
            </>
          )}
        </main>

        <Footer onReturnHome={confirmedOrder ? handleReturnHome : undefined} />
      </div>

      {!confirmedOrder && (
        <>
          {/* Real-Order Social Proof Popup (shows real approved orders from last 48h only) */}
          <RecentOrderPopup />

          {/* Small Floating WhatsApp Button */}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${ebookConfig.brand.name} WhatsApp-এ মেসেজ দিন`}
            className="fixed bottom-20 md:bottom-6 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-[0_12px_28px_rgba(22,163,74,0.35)] transition-transform duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDAC09]"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
          </a>

          {/* Sticky Mobile Bottom CTA Bar (compact, >= 44px button, under 15% mobile viewport cap) */}
          <div className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white/95 border-t border-slate-200 px-4 py-2 flex items-center justify-between gap-3">
            <div className="leading-tight">
              <p className="text-[11px] text-slate-500">PDF · ১৩৫ পৃষ্ঠা</p>
              <p className="text-sm font-bold text-[#0A0E17] tabular-nums">
                {activePackage.priceBn}
              </p>
            </div>
            <button
              type="button"
              onClick={scrollToOrder}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#0A0E17] px-5 py-2.5 text-xs font-semibold text-white shadow-sm cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDAC09]"
            >
              <span>অর্ডার করতে চাই</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
