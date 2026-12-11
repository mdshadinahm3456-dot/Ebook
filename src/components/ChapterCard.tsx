import { useState } from 'react';
import { ArrowRight, BookOpen, Heart } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { ChapterCardItem } from '../config/ebookConfig';

interface ChapterCardProps {
  item: ChapterCardItem;
  index: number;
  onSelect: (item: ChapterCardItem) => void;
}

export function ChapterCard({ item, index, onSelect }: ChapterCardProps) {
  const [liked, setLiked] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.article
      initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.42,
        delay: shouldReduceMotion ? 0 : Math.min(index * 0.06, 0.24),
        ease: [0.16, 1, 0.3, 1],
      }}
      className="group relative mt-12 w-[265px] sm:w-[295px] shrink-0 snap-start rounded-[28px] bg-white px-5 pb-6 pt-28 shadow-[0_16px_42px_rgba(15,23,42,0.06)] transition-transform duration-200 hover:-translate-y-1.5"
    >
      {/* Overlapping Top Rounded Image */}
      <div className="absolute -top-11 left-5 right-5 h-36 overflow-hidden rounded-[22px] bg-[#0B193C] shadow-[0_14px_30px_rgba(11,25,60,0.18)]">
        {!imgFailed && item.image ? (
          <img
            src={item.image}
            alt={`${item.chapterLabel} — ${item.title}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div
            className="flex h-full w-full flex-col justify-end p-4 text-white"
            style={{ backgroundColor: item.fallbackTone }}
          >
            <BookOpen className="mb-1.5 h-5 w-5 text-[#06B6D4]" aria-hidden="true" />
            <span className="text-xs font-semibold text-[#06B6D4]">{item.chapterLabel}</span>
            <span className="text-sm font-bold leading-snug">{item.title}</span>
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="flex items-start justify-between gap-2 pt-2">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-slate-400">
            {item.valueTag} · {item.pagesLabel}
          </p>
          <h3 className="mt-1 text-[17px] font-bold leading-snug text-[#0A0E17] line-clamp-2 min-h-[2.8rem]">
            {item.title}
          </h3>
        </div>

        <button
          type="button"
          onClick={() => setLiked((prev) => !prev)}
          aria-pressed={liked}
          aria-label={liked ? 'পছন্দ থেকে সরান' : 'পছন্দের তালিকায় রাখুন'}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-[#E11D48] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B193C]"
        >
          <Heart
            className={`h-4 w-4 transition-colors ${
              liked ? 'fill-[#E11D48] text-[#E11D48]' : ''
            }`}
            aria-hidden="true"
          />
        </button>
      </div>

      <p
        title={item.subtitle}
        className="mt-2 truncate text-xs leading-relaxed text-slate-500"
      >
        {item.subtitle}
      </p>

      {/* Chapter label in place of price */}
      <div className="mt-5 pr-14 flex items-center justify-between">
        <span className="text-sm font-bold text-[#0B193C] tabular-nums">
          {item.chapterLabel}
        </span>
      </div>

      {/* Notched Black Bottom-Right Corner Tab with Arrow */}
      <button
        type="button"
        onClick={() => onSelect(item)}
        aria-label={`${item.title} — অর্ডার করতে ক্লিক করুন`}
        className="absolute bottom-0 right-0 flex h-13 w-14 items-center justify-center rounded-tl-[22px] rounded-br-[28px] bg-[#0A0E17] text-white transition-colors duration-150 hover:bg-[#0B193C] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-3 right-0 h-3 w-3 rounded-br-xl shadow-[4px_4px_0_0_#0A0E17]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 -left-3 h-3 w-3 rounded-br-xl shadow-[4px_4px_0_0_#0A0E17]"
        />
        <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
      </button>
    </motion.article>
  );
}
