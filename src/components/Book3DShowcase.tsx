import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { ebookConfig } from '../config/ebookConfig';
import { HeroBookFallback, type BookFace } from './HeroBookFallback';

const HeroBookCanvas = lazy(() => import('./HeroBookCanvas'));

interface Book3DShowcaseProps {
  variant?: 'hero' | 'cta';
}

class BookErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // Fallback UI handles WebGL / texture load failures cleanly
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

const faceLabels: Record<BookFace, string> = {
  front: 'সামনের কভার',
  spine: 'স্পাইন',
  back: 'পিছনের কভার',
};

const thumbnailButtons: { face: BookFace; label: string; src: string }[] = [
  { face: 'front', label: 'সামনের কভার', src: ebookConfig.bookImages.front },
  { face: 'spine', label: 'স্পাইন', src: ebookConfig.bookImages.spine },
  { face: 'back', label: 'পিছনের কভার', src: ebookConfig.bookImages.back },
];

export function Book3DShowcase({ variant = 'hero' }: Book3DShowcaseProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const pinTimeoutRef = useRef<number | null>(null);

  const [canUseWebGL, setCanUseWebGL] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [activeFace, setActiveFace] = useState<BookFace>('front');
  const [manualPinFace, setManualPinFace] = useState<BookFace | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cores = navigator.hardwareConcurrency ?? 4;
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;

    let hasWebGL = false;
    try {
      const testCanvas = document.createElement('canvas');
      hasWebGL = !!(testCanvas.getContext('webgl2') || testCanvas.getContext('webgl'));
    } catch {
      hasWebGL = false;
    }

    if (!prefersReducedMotion && hasWebGL && cores > 2 && memory >= 2) {
      setCanUseWebGL(true);
    }
  }, []);

  // Pause continuous rendering with frameloop="demand" when off-screen
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInView(entry.isIntersecting);
        }
      },
      { threshold: 0.05 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Track page scroll progress for hero scroll rotation
  useEffect(() => {
    if (variant !== 'hero') return;

    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      setScrollProgress(progress);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [variant]);

  useEffect(() => {
    return () => {
      if (pinTimeoutRef.current) {
        window.clearTimeout(pinTimeoutRef.current);
      }
    };
  }, []);

  const handleSelectThumbnail = (face: BookFace) => {
    setActiveFace(face);
    setManualPinFace(face);
    if (pinTimeoutRef.current) {
      window.clearTimeout(pinTimeoutRef.current);
    }
    pinTimeoutRef.current = window.setTimeout(() => {
      setManualPinFace(null);
    }, 6000);
  };

  const handleUserDrag = () => {
    if (manualPinFace) {
      setManualPinFace(null);
    }
  };

  const compact = variant === 'cta';
  const showWebGL = canUseWebGL && !contextLost;

  const fallbackNode = (
    <HeroBookFallback
      activeFace={activeFace}
      onSelectFace={handleSelectThumbnail}
      compact={compact}
    />
  );

  return (
    <div ref={wrapperRef} className="relative flex flex-col items-center w-full">
      {/* Live angle label (optional toggle in config) */}
      {ebookConfig.showLabels && showWebGL && (
        <div className="pointer-events-none mb-1 flex items-center justify-center">
          <span className="text-xs font-semibold text-slate-500 transition-opacity duration-200">
            {faceLabels[activeFace]}
          </span>
        </div>
      )}

      {/* 3D Canvas wrapped in ErrorBoundary + Suspense, with CSS 3D fallback */}
      {showWebGL ? (
        <BookErrorBoundary fallback={fallbackNode}>
          <Suspense fallback={fallbackNode}>
            <HeroBookCanvas
              activeFace={activeFace}
              manualPinFace={manualPinFace}
              scrollProgress={scrollProgress}
              isInView={isInView}
              compact={compact}
              onFaceChange={setActiveFace}
              onUserInteract={handleUserDrag}
              onContextLost={() => setContextLost(true)}
              onTextureError={() => setContextLost(true)}
            />
          </Suspense>
        </BookErrorBoundary>
      ) : (
        fallbackNode
      )}

      {/* Three thumbnail buttons below the book (Front / Spine / Back) */}
      <div
        className="mt-2 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5"
        role="group"
        aria-label="বইয়ের দিক পরিবর্তন করুন"
      >
        {thumbnailButtons.map((btn) => {
          const isActive = activeFace === btn.face;
          return (
            <button
              key={btn.face}
              type="button"
              onClick={() => handleSelectThumbnail(btn.face)}
              aria-pressed={isActive}
              className={`group flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold transition-all duration-150 cursor-pointer border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDAC09] ${
                isActive
                  ? 'border-[#0A0E17] text-[#0A0E17] shadow-sm ring-2 ring-[#FDAC09]'
                  : 'border-slate-200/80 text-slate-600 hover:border-[#FDAC09] hover:text-[#0A0E17]'
              }`}
            >
              <img
                src={btn.src}
                alt={btn.label}
                loading="lazy"
                referrerPolicy="no-referrer"
                className={`h-7 rounded object-cover bg-[#0B193C] ${
                  btn.face === 'spine' ? 'w-2.5' : 'w-5'
                }`}
              />
              <span className="whitespace-nowrap">{btn.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
