import { useState } from 'react';
import { Expand, MessageCircle, Star } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { ReviewScreenshotItem } from '../config/ebookConfig';

interface ReviewGridProps {
  items: readonly ReviewScreenshotItem[];
  onSelect: (index: number) => void;
}

function ReviewSlot({
  item,
  index,
  onSelect,
}: {
  item: ReviewScreenshotItem;
  index: number;
  onSelect: (index: number) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const hasImage = Boolean(item.imageUrl) && !imgFailed;
  const initials = item.readerName.slice(0, 2);

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{
        duration: 0.35,
        delay: shouldReduceMotion ? 0 : Math.min((index % 6) * 0.04, 0.2),
        ease: [0.16, 1, 0.3, 1],
      }}
      className="break-inside-avoid"
    >
      <button
        type="button"
        onClick={() => onSelect(index)}
        aria-label={`${item.readerName}-এর রিভিউ বড় করে দেখুন`}
        className="group relative w-full text-left overflow-hidden rounded-2xl bg-white p-3.5 sm:p-4 shadow-[0_12px_32px_rgba(15,23,42,0.05)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_38px_rgba(11,25,60,0.10)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B193C]"
      >
        {hasImage ? (
          <figure>
            <img
              src={item.imageUrl}
              alt={`${item.readerName}-এর রিভিউ স্ক্রিনশট`}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full rounded-xl object-cover"
            />
            <figcaption className="mt-2.5 flex items-center justify-between gap-2 text-xs text-slate-500">
              <span className="truncate font-medium text-[#0A0E17]">{item.readerName}</span>
              <span className="truncate text-[11px]">{item.platform}</span>
            </figcaption>
          </figure>
        ) : (
          <div>
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0B193C] text-xs font-bold text-white">
                  {initials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#0A0E17]">
                    {item.readerName}
                  </p>
                  <p className="truncate text-[11px] text-slate-400">
                    {item.readerRole}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-400 shrink-0">
                <MessageCircle className="h-3 w-3 text-[#06B6D4]" aria-hidden="true" />
                <span className="hidden sm:inline">{item.platform}</span>
              </span>
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
              {item.message}
            </p>

            <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
              <div
                className="flex items-center gap-0.5 text-[#FACC15]"
                aria-label={`${item.rating} স্টার`}
              >
                {Array.from({ length: item.rating }).map((_, idx) => (
                  <Star key={idx} className="h-3 w-3 fill-[#FACC15] text-[#FACC15]" aria-hidden="true" />
                ))}
              </div>
              <span>{item.timeAgo}</span>
            </div>
          </div>
        )}

        {/* Subtle zoom affordance on hover */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#0A0E17]/80 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100"
        >
          <Expand className="h-3.5 w-3.5" />
        </span>
      </button>
    </motion.div>
  );
}

export function ReviewGrid({ items, onSelect }: ReviewGridProps) {
  return (
    <div className="columns-2 lg:columns-3 gap-4 space-y-4">
      {items.map((shot, index) => (
        <ReviewSlot
          key={shot.id}
          item={shot}
          index={index}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
