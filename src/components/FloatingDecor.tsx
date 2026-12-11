import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';

interface ParallaxProps {
  children: React.ReactNode;
  offset?: number;
  className?: string;
}

export function ParallaxFloat({ children, offset = 28, className = '' }: ParallaxProps) {
  const ref = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [offset, -offset]);

  return (
    <motion.div
      ref={ref}
      style={shouldReduceMotion ? undefined : { y }}
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      {children}
    </motion.div>
  );
}

export function BookmarkDecor({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 84 132"
      fill="none"
      className={`drop-shadow-[0_18px_24px_rgba(11,25,60,0.22)] ${className}`}
    >
      <path
        d="M14 14C14 8.47715 18.4772 4 24 4H60C65.5228 4 70 8.47715 70 14V118.2C70 121.65 66.086 123.64 63.307 121.59L44.36 107.61C42.96 106.58 41.04 106.58 39.64 107.61L20.693 121.59C17.914 123.64 14 121.65 14 118.2V14Z"
        fill="#0B193C"
      />
      <path
        d="M22 14C22 11.7909 23.7909 10 26 10H58C60.2091 10 62 11.7909 62 14V104L44.36 91C42.96 89.97 41.04 89.97 39.64 91L22 104V14Z"
        stroke="#06B6D4"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      <circle cx="42" cy="28" r="7" fill="#FACC15" />
      <circle cx="42" cy="28" r="3" fill="#0B193C" />
    </svg>
  );
}

export function PenDecor({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 56"
      fill="none"
      className={`drop-shadow-[0_16px_22px_rgba(15,23,42,0.20)] ${className}`}
    >
      <g transform="rotate(-14 80 28)">
        <rect x="26" y="18" width="106" height="16" rx="8" fill="#0F172A" />
        <rect x="100" y="18" width="8" height="16" fill="#FACC15" />
        <rect x="44" y="16" width="38" height="4" rx="2" fill="#94A3B8" />
        <path d="M26 19L8 26L26 33V19Z" fill="#CBD5E1" />
        <path d="M13 24.1L8 26L13 27.9V24.1Z" fill="#0F172A" />
        <rect x="132" y="21" width="10" height="10" rx="4" fill="#06B6D4" />
      </g>
    </svg>
  );
}

export function PaperPieceDecor({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      className={`drop-shadow-[0_16px_24px_rgba(15,23,42,0.12)] ${className}`}
    >
      <path
        d="M16 14C16 10.6863 18.6863 8 22 8H62L80 26V78C80 81.3137 77.3137 84 74 84H22C18.6863 84 16 81.3137 16 78V14Z"
        fill="#FFFFFF"
      />
      <path d="M62 8L80 26H66C63.7909 26 62 24.2091 62 22V8Z" fill="#E2E8F0" />
      <rect x="27" y="36" width="34" height="4" rx="2" fill="#0B193C" fillOpacity="0.16" />
      <rect x="27" y="47" width="42" height="4" rx="2" fill="#0B193C" fillOpacity="0.10" />
      <rect x="27" y="58" width="26" height="4" rx="2" fill="#06B6D4" fillOpacity="0.45" />
    </svg>
  );
}

export function LeafDecor({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 88 88"
      fill="none"
      className={`drop-shadow-[0_14px_20px_rgba(11,25,60,0.14)] ${className}`}
    >
      <path
        d="M72 14C42 14 20 34 18 66C50 64 72 44 72 14Z"
        fill="#0F766E"
      />
      <path
        d="M72 14C50 32 32 50 14 74"
        stroke="#A7F3D0"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SparkleDecor({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={`drop-shadow-[0_10px_16px_rgba(6,182,212,0.22)] ${className}`}
    >
      <path
        d="M32 6L36.8 27.2L58 32L36.8 36.8L32 58L27.2 36.8L6 32L27.2 27.2L32 6Z"
        fill="#06B6D4"
      />
      <circle cx="52" cy="14" r="4" fill="#FACC15" />
    </svg>
  );
}

export function FooterCornerDecor() {
  return (
    <div
      className="pointer-events-none select-none flex items-end gap-2"
      aria-hidden="true"
    >
      <PaperPieceDecor className="w-16 h-16 -rotate-12 translate-y-2" />
      <BookmarkDecor className="w-14 h-24 rotate-12" />
    </div>
  );
}
