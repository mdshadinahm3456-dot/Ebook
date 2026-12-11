import { ArrowRight, FileText, Infinity as InfinityIcon, Smartphone, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { ebookConfig, type PackageOption } from '../config/ebookConfig';
import { Book3DShowcase } from './Book3DShowcase';
import { CountdownBadge } from './CountdownBadge';
import {
  BookmarkDecor,
  LeafDecor,
  PaperPieceDecor,
  ParallaxFloat,
  PenDecor,
  SparkleDecor,
} from './FloatingDecor';

interface HeroSectionProps {
  onOrderClick: () => void;
  activePackage: PackageOption;
}

const iconMap = {
  file: FileText,
  smartphone: Smartphone,
  zap: Zap,
  infinity: InfinityIcon,
};

export function HeroSection({ onOrderClick, activePackage }: HeroSectionProps) {

  return (
    <section className="relative px-6 sm:px-10 lg:px-14 pt-6 pb-16 lg:pt-10 lg:pb-24">
      {/* Decorative Parallax Elements */}
      <ParallaxFloat offset={22} className="hidden md:block absolute -top-4 left-[44%] z-20">
        <LeafDecor className="w-14 h-14 -rotate-12 opacity-90" />
      </ParallaxFloat>
      <ParallaxFloat offset={-26} className="hidden lg:block absolute top-14 -right-6 z-20">
        <BookmarkDecor className="w-12 h-20 rotate-12" />
      </ParallaxFloat>
      <ParallaxFloat offset={18} className="hidden md:block absolute bottom-6 left-[42%] z-20">
        <PaperPieceDecor className="w-16 h-16 rotate-6" />
      </ParallaxFloat>
      <ParallaxFloat offset={-18} className="hidden sm:block absolute bottom-12 right-4 z-20">
        <SparkleDecor className="w-10 h-10" />
      </ParallaxFloat>
      <ParallaxFloat offset={16} className="hidden lg:block absolute top-4 left-2 z-0 opacity-80">
        <PenDecor className="w-24 h-10 -rotate-12" />
      </ParallaxFloat>

      <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-6">
        {/* Left Column: 3-line bold headline, CTA pill, 4 feature chips */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 lg:col-span-6 space-y-6"
        >
          <p className="font-display text-xs font-bold tracking-[0.14em] uppercase text-[#0B193C]">
            {ebookConfig.book.title}
          </p>

          <h1
            className="text-[2.35rem] sm:text-[3.1rem] lg:text-[3.45rem] font-bold leading-[1.12] tracking-tight text-[#0A0E17]"
            style={{ textWrap: 'balance' }}
          >
            {ebookConfig.hero.headlineLines.map((line, index) => (
              <span key={line} className="block">
                {index === 1 ? (
                  <span className="text-[#0B193C] underline decoration-[#FDAC09] decoration-4 underline-offset-8">
                    {line}
                  </span>
                ) : (
                  line
                )}
              </span>
            ))}
          </h1>

          <p className="max-w-lg text-[15px] sm:text-base leading-relaxed text-slate-500">
            {ebookConfig.hero.subtitle}
          </p>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-1">
            <button
              type="button"
              onClick={onOrderClick}
              className="inline-flex min-h-[48px] items-center justify-center gap-3 rounded-full bg-[#0A0E17] px-7 py-3.5 text-sm sm:text-base font-semibold text-white shadow-[0_14px_30px_rgba(10,14,23,0.24)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0B193C] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDAC09]"
            >
              <span>{ebookConfig.hero.ctaLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex flex-col gap-1">
              <div className="flex items-baseline gap-2 text-sm tabular-nums">
                <span className="font-bold text-[#0A0E17] text-lg">{activePackage.priceBn}</span>
                {activePackage.oldPriceBn && (
                  <span className="text-slate-400 line-through">{activePackage.oldPriceBn}</span>
                )}
                <span className="text-xs font-semibold text-[#0B193C]">· {activePackage.shortTitle}</span>
              </div>
              <CountdownBadge />
            </div>
          </div>

          {/* Row of 4 small white rounded square icon chips */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 max-w-lg">
            {ebookConfig.hero.chips.map((chip) => {
              const Icon = iconMap[chip.icon];
              return (
                <div
                  key={chip.id}
                  className="flex flex-col items-start gap-2 rounded-2xl bg-white p-3.5 shadow-[0_10px_28px_rgba(15,23,42,0.06)]"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EEF2F8] text-[#0B193C]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold text-[#0A0E17] leading-snug">
                    {chip.label}
                  </span>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Right Column: Large 3D eBook overlapping right edge */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 lg:col-span-6 lg:-mr-10"
        >
          <Book3DShowcase variant="hero" />
        </motion.div>
      </div>
    </section>
  );
}
