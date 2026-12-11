import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ebookConfig, type ChapterCardItem } from '../config/ebookConfig';
import { ChapterCard } from './ChapterCard';

interface WhatsInsideSectionProps {
  onSelectChapter: (chapter: ChapterCardItem) => void;
}

export function WhatsInsideSection({ onSelectChapter }: WhatsInsideSectionProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  const scrollByAmount = (direction: 'left' | 'right') => {
    const container = scrollRef.current;
    if (!container) return;
    const distance = direction === 'left' ? -315 : 315;
    container.scrollBy({
      left: distance,
      behavior: shouldReduceMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <section
      id="whats-inside"
      className="px-6 sm:px-10 lg:px-14 py-12 lg:py-18"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-10">
        {/* Left: Horizontally scrollable row (~2 visible cards on desktop) */}
        <div className="lg:col-span-7 order-2 lg:order-1 min-w-0">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400">
              সবগুলো অধ্যায় দেখতে ডানে-বামে স্ক্রল করুন
            </span>
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollByAmount('left')}
                aria-label="আগের অধ্যায় দেখুন"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0A0E17] shadow-sm border border-slate-200/80 hover:bg-[#0A0E17] hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B193C]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollByAmount('right')}
                aria-label="পরের অধ্যায় দেখুন"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0A0E17] shadow-sm border border-slate-200/80 hover:bg-[#0A0E17] hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B193C]"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            ref={scrollRef}
            className="no-scrollbar flex gap-6 overflow-x-auto pb-4 pt-2 snap-x snap-mandatory scroll-smooth"
          >
            {ebookConfig.whatsInside.chapters.map((chapter, index) => (
              <ChapterCard
                key={chapter.id}
                item={chapter}
                index={index}
                onSelect={onSelectChapter}
              />
            ))}
          </div>
        </div>

        {/* Right: Bold heading + short grey paragraph */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 order-1 lg:order-2 space-y-4"
        >
          <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B193C]">
            WHAT&apos;S INSIDE
          </p>
          <h2
            className="text-3xl sm:text-4xl font-bold leading-[1.18] text-[#0A0E17]"
            style={{ textWrap: 'balance' }}
          >
            {ebookConfig.whatsInside.heading}
          </h2>
          <p className="text-[15px] leading-relaxed text-slate-500 max-w-md">
            {ebookConfig.whatsInside.description}
          </p>
        </motion.div>
      </div>
    </section>
  );
}
