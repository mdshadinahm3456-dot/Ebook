import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, MessageCircle, Star, X } from 'lucide-react';
import { toBengaliDigits, type ReviewScreenshotItem } from '../config/ebookConfig';

interface LightboxProps {
  items: readonly ReviewScreenshotItem[];
  activeIndex: number | null;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export function Lightbox({
  items,
  activeIndex,
  onClose,
  onPrev,
  onNext,
}: LightboxProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [activeIndex]);

  useEffect(() => {
    if (activeIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onPrev();
      if (e.key === 'ArrowRight') onNext();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, onClose, onPrev, onNext]);

  if (activeIndex === null || !items[activeIndex]) {
    return null;
  }

  const item = items[activeIndex];
  const hasImage = Boolean(item.imageUrl) && !imgFailed;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${item.readerName}-এর রিভিউ`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg rounded-[28px] bg-white p-5 sm:p-7 shadow-[0_28px_80px_rgba(0,0,0,0.35)]"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <span className="text-xs font-semibold text-slate-400 tabular-nums">
            রিভিউ {toBengaliDigits(activeIndex + 1)} / {toBengaliDigits(items.length)}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="লাইটবক্স বন্ধ করুন"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-[#0A0E17] hover:bg-[#0A0E17] hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B193C]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Content */}
        <div className="py-5">
          {hasImage ? (
            <figure>
              <img
                src={item.imageUrl}
                alt={`${item.readerName}-এর রিভিউ স্ক্রিনশট`}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="max-h-[60vh] w-full rounded-2xl object-contain bg-slate-50"
              />
              <figcaption className="mt-3 text-center text-sm font-semibold text-[#0A0E17]">
                {item.readerName} · <span className="font-normal text-slate-500">{item.readerRole}</span>
              </figcaption>
            </figure>
          ) : (
            <div className="rounded-2xl bg-[#F5F7FA] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0B193C] text-sm font-bold text-white">
                    {item.readerName.slice(0, 2)}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#0A0E17]">{item.readerName}</p>
                    <p className="text-xs text-slate-500">{item.readerRole}</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <MessageCircle className="h-4 w-4 text-[#06B6D4]" aria-hidden="true" />
                  {item.platform}
                </span>
              </div>

              <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#0A0E17]">
                “{item.message}”
              </p>

              <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                <div className="flex items-center gap-1 text-[#FACC15]">
                  {Array.from({ length: item.rating }).map((_, idx) => (
                    <Star key={idx} className="h-4 w-4 fill-[#FACC15] text-[#FACC15]" aria-hidden="true" />
                  ))}
                </div>
                <span>{item.timeAgo}</span>
              </div>
            </div>
          )}
        </div>

        {/* Next / Prev Controls */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={onPrev}
            aria-label="আগের রিভিউ দেখুন"
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#0A0E17] hover:bg-[#0A0E17] hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B193C]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>আগেরটি</span>
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="পরের রিভিউ দেখুন"
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#0A0E17] hover:bg-[#0A0E17] hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B193C]"
          >
            <span>পরেরটি</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
