import { BookOpen, FileText, Smartphone, Tablet } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ebookConfig, type DeviceBadgeItem } from '../config/ebookConfig';
import { DeviceMockups } from './DeviceMockups';

const deviceIconMap: Record<DeviceBadgeItem['icon'], typeof FileText> = {
  file: FileText,
  smartphone: Smartphone,
  tablet: Tablet,
  book: BookOpen,
};

export function DevicePreviewSection() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section className="px-6 sm:px-10 lg:px-14 py-14 lg:py-20">
      <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-12">
        {/* Left: Two Overlapping Phone Mockups */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6"
        >
          <DeviceMockups />
        </motion.div>

        {/* Right: Heading, short paragraph, 4 black App-Store-style badges, and delivery line */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{
            duration: 0.45,
            delay: shouldReduceMotion ? 0 : 0.08,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="lg:col-span-6 space-y-5"
        >
          <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B193C]">
            READ ANYWHERE
          </p>
          <h2
            className="text-3xl sm:text-4xl font-bold leading-[1.18] text-[#0A0E17]"
            style={{ textWrap: 'balance' }}
          >
            {ebookConfig.readAnyDevice.heading}
          </h2>
          <p className="text-[15px] leading-relaxed text-slate-500 max-w-lg">
            {ebookConfig.readAnyDevice.description}
          </p>

          {/* 4 Black Rounded-Rectangle Format Badges (App Store / Google Play style) */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-3 pt-1">
            {ebookConfig.readAnyDevice.badges.map((badge) => {
              const Icon = deviceIconMap[badge.icon];
              return (
                <div
                  key={badge.id}
                  className="inline-flex items-center gap-2.5 rounded-2xl bg-[#0A0E17] px-4 py-2.5 text-white shadow-[0_10px_24px_rgba(10,14,23,0.16)]"
                >
                  <Icon className="h-5 w-5 shrink-0 text-[#06B6D4]" aria-hidden="true" />
                  <div className="leading-tight">
                    <p className="text-[10px] font-medium text-slate-300 whitespace-nowrap">
                      {badge.sublabel}
                    </p>
                    <p className="text-sm font-bold text-white whitespace-nowrap">
                      {badge.label}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-xs sm:text-sm font-medium text-slate-500">
            {ebookConfig.readAnyDevice.deliveryNote}
          </p>
        </motion.div>
      </div>
    </section>
  );
}
