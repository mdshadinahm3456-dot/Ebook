import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { WrittenTestimonial } from '../config/ebookConfig';

interface TestimonialCarouselProps {
  items: readonly WrittenTestimonial[];
}

export function TestimonialCarousel({ items }: TestimonialCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (isPaused || shouldReduceMotion || items.length <= 1) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [isPaused, shouldReduceMotion, items.length]);

  const current = items[activeIndex];
  if (!current) return null;

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % items.length);
  };

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="mt-10 rounded-[28px] bg-white p-6 sm:p-8 shadow-[0_16px_42px_rgba(15,23,42,0.06)]"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex-1 min-w-0">
          <AnimatePresence mode="wait">
            <motion.blockquote
              key={current.id}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4"
            >
              <div
                className="flex items-center gap-1 text-[#FACC15]"
                aria-label={`${current.rating} স্টার রেটিং`}
              >
                {Array.from({ length: current.rating }).map((_, idx) => (
                  <Star
                    key={idx}
                    className="h-4 w-4 fill-[#FACC15] text-[#FACC15]"
                    aria-hidden="true"
                  />
                ))}
              </div>

              <p className="text-base sm:text-lg font-medium leading-relaxed text-[#0A0E17]">
                “{current.quote}”
              </p>

              <footer className="flex items-center gap-3 pt-1">
                {current.avatarUrl ? (
                  <img
                    src={current.avatarUrl}
                    alt={current.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-10 w-10 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0B193C] text-xs font-bold text-white">
                    {current.name.slice(0, 2)}
                  </span>
                )}
                <div className="text-xs sm:text-sm">
                  <p className="font-bold text-[#0A0E17]">{current.name}</p>
                  <p className="text-slate-500">
                    {current.role} · {current.location}
                  </p>
                </div>
              </footer>
            </motion.blockquote>
          </AnimatePresence>
        </div>

        {/* Manual Controls & Dots */}
        <div className="flex items-center justify-between md:flex-col md:items-end gap-4 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="আগের মতামত"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0A0E17] hover:bg-[#0A0E17] hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B193C]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="পরের মতামত"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0A0E17] hover:bg-[#0A0E17] hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B193C]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-1.5" role="tablist" aria-label="রিভিউ স্লাইড">
            {items.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`${item.name}-এর মতামত দেখুন`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-2 rounded-full transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B193C] ${
                    isActive ? 'w-6 bg-[#0B193C]' : 'w-2 bg-slate-200 hover:bg-slate-300'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
