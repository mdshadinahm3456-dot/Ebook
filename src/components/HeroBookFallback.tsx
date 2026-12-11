import { useState } from 'react';
import { ebookConfig } from '../config/ebookConfig';

export type BookFace = 'front' | 'spine' | 'back';

interface HeroBookFallbackProps {
  activeFace?: BookFace;
  onSelectFace?: (face: BookFace) => void;
  compact?: boolean;
}

const faceLabelMap: Record<BookFace, string> = {
  front: 'সামনের কভার',
  spine: 'স্পাইন',
  back: 'পিছনের কভার',
};

export function HeroBookFallback({
  activeFace: controlledFace,
  onSelectFace,
  compact = false,
}: HeroBookFallbackProps) {
  const [internalFace, setInternalFace] = useState<BookFace>('front');
  const activeFace = controlledFace ?? internalFace;

  const selectFace = (face: BookFace) => {
    setInternalFace(face);
    onSelectFace?.(face);
  };

  const handleTapFlip = () => {
    const order: BookFace[] = ['front', 'spine', 'back'];
    const next = order[(order.indexOf(activeFace) + 1) % order.length];
    selectFace(next);
  };

  const bookWidth = compact ? 180 : 240;
  const bookHeight = compact ? 270 : 360;
  const bookDepth = compact ? 32 : 44;

  const transformByFace: Record<BookFace, string> = {
    front: 'rotateY(-12deg) rotateX(4deg)',
    spine: 'rotateY(84deg) rotateX(2deg)',
    back: 'rotateY(180deg) rotateX(4deg)',
  };

  return (
    <div className="relative mx-auto flex flex-col items-center justify-center py-4 select-none">
      {ebookConfig.showLabels && (
        <span className="mb-3 text-xs font-semibold text-slate-500">
          {faceLabelMap[activeFace]}
        </span>
      )}

      {/* CSS 3D Transform Book using all 3 uploaded images */}
      <button
        type="button"
        onClick={handleTapFlip}
        aria-label="বইয়ের সামনের, স্পাইন ও পিছনের কভার দেখতে ক্লিক করুন"
        className="group relative cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDAC09] rounded-xl"
        style={{
          width: `${bookWidth}px`,
          height: `${bookHeight}px`,
          perspective: '1200px',
        }}
      >
        <div
          className="relative h-full w-full transition-transform duration-700 ease-out"
          style={{
            transformStyle: 'preserve-3d',
            transform: transformByFace[activeFace],
          }}
        >
          {/* Front Cover (+Z) */}
          <div
            className="absolute inset-0 overflow-hidden rounded-r-md shadow-xl bg-[#0B193C]"
            style={{
              transform: `translateZ(${bookDepth / 2}px)`,
              backfaceVisibility: 'hidden',
            }}
          >
            <img
              src={ebookConfig.bookImages.front}
              alt={`${ebookConfig.book.title} — সামনের কভার`}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>

          {/* Back Cover (-Z) */}
          <div
            className="absolute inset-0 overflow-hidden rounded-l-md shadow-xl bg-[#0B193C]"
            style={{
              transform: `rotateY(180deg) translateZ(${bookDepth / 2}px)`,
              backfaceVisibility: 'hidden',
            }}
          >
            <img
              src={ebookConfig.bookImages.back}
              alt={`${ebookConfig.book.title} — পিছনের কভার`}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>

          {/* Spine (-X) */}
          <div
            className="absolute top-0 bottom-0 overflow-hidden bg-[#08163A]"
            style={{
              width: `${bookDepth}px`,
              left: `${-bookDepth / 2}px`,
              transform: 'rotateY(-90deg)',
              backfaceVisibility: 'hidden',
            }}
          >
            <img
              src={ebookConfig.bookImages.spine}
              alt={`${ebookConfig.book.title} — স্পাইন`}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>

          {/* Right Paper Edge (+X) */}
          <div
            className="absolute top-1 bottom-1 bg-[#F5EFE4] border-y border-slate-300/60"
            style={{
              width: `${bookDepth - 4}px`,
              right: `${-(bookDepth - 4) / 2}px`,
              transform: 'rotateY(90deg)',
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(15,23,42,0.06) 0px, rgba(15,23,42,0.06) 1px, transparent 1px, transparent 3px)',
            }}
          />
        </div>
      </button>

      {/* Soft ground shadow */}
      <div
        className="mt-5 h-5 w-44 rounded-full bg-slate-900/20 blur-xl"
        aria-hidden="true"
      />
    </div>
  );
}
