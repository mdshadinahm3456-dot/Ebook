import { useState } from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ebookConfig } from '../config/ebookConfig';
import { BenefitItem } from './BenefitItem';
import {
  BookmarkDecor,
  ParallaxFloat,
  PenDecor,
  SparkleDecor,
} from './FloatingDecor';

interface BigBenefitSectionProps {
  onOrderClick?: () => void;
}

export function BigBenefitSection({ onOrderClick }: BigBenefitSectionProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const handleCtaClick = () => {
    if (onOrderClick) {
      onOrderClick();
      return;
    }
    const el = document.getElementById('order');
    if (el) {
      el.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
  };

  return (
    <section className="relative px-6 sm:px-10 lg:px-14 py-14 lg:py-20">
      {/* 3 Floating Decorative Objects with Parallax on Scroll */}
      <ParallaxFloat offset={-22} className="hidden lg:block absolute top-6 right-8 z-20">
        <SparkleDecor className="w-10 h-10" />
      </ParallaxFloat>
      <ParallaxFloat offset={24} className="hidden md:block absolute top-10 left-[46%] z-0">
        <BookmarkDecor className="w-11 h-16 -rotate-12 opacity-85" />
      </ParallaxFloat>
      <ParallaxFloat offset={-18} className="hidden md:block absolute bottom-32 left-4 z-0">
        <PenDecor className="w-24 h-9 rotate-6 opacity-85" />
      </ParallaxFloat>

      <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-12">
        {/* Left: Bold 3-line heading + short grey paragraph + black CTA pill */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 lg:col-span-6 space-y-6"
        >
          <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B193C]">
            WHY THIS HANDBOOK
          </p>

          <h2
            className="text-3xl sm:text-4xl lg:text-[2.65rem] font-bold leading-[1.18] text-[#0A0E17]"
            style={{ textWrap: 'balance' }}
          >
            {ebookConfig.bigBenefit.headingLines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </h2>

          <p className="text-[15px] leading-relaxed text-slate-500 max-w-xl">
            {ebookConfig.bigBenefit.subtext}
          </p>

          <div className="pt-1">
            <button
              type="button"
              onClick={handleCtaClick}
              className="inline-flex items-center justify-center gap-3 rounded-full bg-[#0A0E17] px-7 py-4 text-sm sm:text-base font-semibold text-white shadow-[0_14px_30px_rgba(10,14,23,0.22)] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#0B193C] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]"
            >
              <span>{ebookConfig.bigBenefit.ctaLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </motion.div>

        {/* Right: Large floating book showcase with red circular serif price badge */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, delay: shouldReduceMotion ? 0 : 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 relative flex justify-center"
        >
          <div className="relative w-full max-w-[480px]">
            <div className="animate-book-float overflow-hidden rounded-[34px] bg-white p-3 shadow-[0_28px_68px_rgba(11,25,60,0.14)]">
              {!imgFailed ? (
                <img
                  src={ebookConfig.book.showcaseImage}
                  alt={`${ebookConfig.book.title} — বইয়ের কভার প্রিভিউ`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full aspect-[4/3] rounded-[26px] object-cover"
                />
              ) : (
                <div className="flex w-full aspect-[4/3] flex-col items-center justify-center rounded-[26px] bg-[#0B193C] p-6 text-center text-white">
                  <BookOpen className="h-10 w-10 text-[#06B6D4] mb-3" aria-hidden="true" />
                  <p className="text-lg font-bold">{ebookConfig.book.title}</p>
                  <p className="mt-1 text-xs text-slate-300">{ebookConfig.book.format}</p>
                </div>
              )}
            </div>

            {/* Logo-Amber Circular Price Badge with Serif Numerals, slowly pulsing/rotating */}
            <div className="animate-badge-pulse absolute -top-5 -right-3 sm:-right-5 flex h-24 w-24 sm:h-28 sm:w-28 flex-col items-center justify-center rounded-full bg-[#FDAC09] text-[#0A0E17] shadow-[0_16px_34px_rgba(253,172,9,0.42)]">
              <span className="text-[11px] font-bold tracking-wide text-[#0A0E17]/80">
                {ebookConfig.bigBenefit.badgeSubtext}
              </span>
              <span className="font-serif-price text-2xl sm:text-3xl font-extrabold leading-none tabular-nums">
                {ebookConfig.bigBenefit.badgePrice}
              </span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Below: 4 Benefit Items in a row (2x2 grid on mobile, 4 columns on desktop) */}
      <div className="relative z-10 mt-10 lg:mt-14 grid grid-cols-2 lg:grid-cols-4 gap-4">
        {ebookConfig.bigBenefit.benefits.map((benefit, index) => (
          <BenefitItem key={benefit.id} item={benefit} index={index} />
        ))}
      </div>
    </section>
  );
}
