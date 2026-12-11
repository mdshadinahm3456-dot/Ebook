import { Compass, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { BenefitChip } from '../config/ebookConfig';

const benefitIconMap = {
  compass: Compass,
  layers: Layers,
  sparkles: Sparkles,
  shield: ShieldCheck,
  file: Layers,
  smartphone: Compass,
  zap: Sparkles,
  infinity: ShieldCheck,
};

interface BenefitItemProps {
  item: BenefitChip;
  index: number;
}

export function BenefitItem({ item, index }: BenefitItemProps) {
  const Icon = benefitIconMap[item.iconName];
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: 0.4,
        delay: shouldReduceMotion ? 0 : Math.min(index * 0.07, 0.25),
        ease: [0.16, 1, 0.3, 1],
      }}
      className="flex flex-col sm:flex-row items-start gap-3 rounded-2xl bg-white p-4 shadow-[0_12px_32px_rgba(15,23,42,0.05)] transition-transform duration-200 hover:-translate-y-0.5"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F2F5F9] text-[#0B193C] shadow-xs">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <h3 className="text-sm font-bold text-[#0A0E17] leading-snug">
          {item.title}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          {item.description}
        </p>
      </div>
    </motion.div>
  );
}
