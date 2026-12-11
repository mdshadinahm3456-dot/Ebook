import { useEffect, useRef, useState } from 'react';
import { ShoppingBag, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { toBengaliDigits } from '../config/ebookConfig';

interface PublicRecentOrder {
  first_name: string;
  city: string;
  package: string;
  created_at: string;
}

const SESSION_DISMISS_KEY = 'porteboi_order_popup_closed';
const MAX_AGE_MS = 48 * 60 * 60 * 1000;

function formatRelativeTimeBn(isoDate: string): string {
  const createdMs = Date.parse(isoDate);
  if (!Number.isFinite(createdMs)) return 'কিছুক্ষণ আগে';

  const diffSec = Math.max(0, Math.floor((Date.now() - createdMs) / 1000));
  if (diffSec < 60) return 'এইমাত্র';

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${toBengaliDigits(diffMin)} মিনিট আগে`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${toBengaliDigits(diffHours)} ঘণ্টা আগে`;

  const diffDays = Math.floor(diffHours / 24);
  return `${toBengaliDigits(diffDays)} দিন আগে`;
}

export function RecentOrderPopup() {
  const [orders, setOrders] = useState<PublicRecentOrder[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [isClosed, setIsClosed] = useState(() => {
    try {
      return sessionStorage.getItem(SESSION_DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  const shouldReduceMotion = useReducedMotion();
  const hideTimerRef = useRef<number | null>(null);
  const nextTimerRef = useRef<number | null>(null);

  // Fetch real approved public orders only (never fake/sample data)
  useEffect(() => {
    if (isClosed) return;

    let cancelled = false;

    const loadOrders = async () => {
      try {
        const res = await fetch('/api/recent-orders', {
          headers: { Accept: 'application/json' },
        });
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) return;

        const data = await res.json();
        if (cancelled || !data || !Array.isArray(data.orders)) return;

        const now = Date.now();
        const valid = (data.orders as PublicRecentOrder[]).filter((item) => {
          if (!item || !item.first_name || !item.package || !item.created_at) return false;
          const ts = Date.parse(item.created_at);
          return Number.isFinite(ts) && ts <= now && now - ts <= MAX_AGE_MS;
        });

        if (valid.length > 0) {
          setOrders(valid);
        }
      } catch {
        // Silently show nothing when API is unreachable
      }
    };

    loadOrders();
    return () => {
      cancelled = true;
    };
  }, [isClosed]);

  // Cycle display: show for 5s, wait 18s (15-25s range) before showing next
  useEffect(() => {
    if (isClosed || orders.length === 0) return;

    let active = true;

    const scheduleShow = (delayMs: number, idx: number) => {
      nextTimerRef.current = window.setTimeout(() => {
        if (!active) return;
        setCurrentIndex(idx);
        setIsVisible(true);

        hideTimerRef.current = window.setTimeout(() => {
          if (!active) return;
          setIsVisible(false);
          const nextIdx = (idx + 1) % orders.length;
          const randomGap = 15000 + Math.floor(Math.random() * 10000); // 15-25s
          scheduleShow(randomGap, nextIdx);
        }, 5000);
      }, delayMs);
    };

    scheduleShow(3500, 0);

    return () => {
      active = false;
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      if (nextTimerRef.current) window.clearTimeout(nextTimerRef.current);
    };
  }, [isClosed, orders]);

  const handleClose = () => {
    setIsVisible(false);
    setIsClosed(true);
    try {
      sessionStorage.setItem(SESSION_DISMISS_KEY, '1');
    } catch {
      // Ignore storage failure
    }
  };

  if (isClosed || orders.length === 0) {
    return null;
  }

  const activeOrder = orders[currentIndex];
  if (!activeOrder) return null;

  const timeAgo = formatRelativeTimeBn(activeOrder.created_at);
  const cityText = activeOrder.city || 'বাংলাদেশ';

  return (
    <div
      aria-live="polite"
      className="fixed bottom-[76px] md:bottom-6 left-4 z-30 max-w-[310px] w-[calc(100vw-2rem)] sm:w-auto pointer-events-none"
    >
      <AnimatePresence>
        {isVisible && (
          <motion.aside
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: -24, y: 12 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: -20, y: 8 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_18px_42px_rgba(10,14,23,0.14)]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0A0E17] text-[#FDAC09]">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            </span>

            <div className="min-w-0 flex-1 text-xs leading-relaxed text-[#0A0E17]">
              <p>
                <strong>{activeOrder.first_name}</strong>, {cityText} থেকে {timeAgo}{' '}
                <strong className="text-[#0B193C]">{activeOrder.package}</strong> অর্ডার করেছেন
              </p>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="নোটিফিকেশন বন্ধ করুন"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-[#0A0E17] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDAC09]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
