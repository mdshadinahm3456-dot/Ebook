import { ArrowRight } from 'lucide-react';
import { ebookConfig } from '../config/ebookConfig';

export function HowToGetAndAuthorSection() {
  return (
    <section id="how-to-get" className="px-6 sm:px-10 lg:px-14 py-14 lg:py-18">
      <div className="text-center max-w-2xl mx-auto">
        <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B193C]">
          SIMPLE DELIVERY
        </p>
        <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-[#0A0E17]">
          {ebookConfig.howToGet.heading}
        </h2>
        <p className="mt-2 text-[15px] text-slate-500">
          {ebookConfig.howToGet.subheading}
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
        {ebookConfig.howToGet.steps.map((s, idx) => (
          <div
            key={s.step}
            className="relative rounded-[26px] bg-white p-6 shadow-[0_14px_34px_rgba(15,23,42,0.05)]"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0B193C] text-base font-bold text-[#FACC15] tabular-nums">
                {s.step}
              </span>
              {idx < ebookConfig.howToGet.steps.length - 1 && (
                <ArrowRight className="hidden md:block h-5 w-5 text-slate-300" aria-hidden="true" />
              )}
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#0A0E17]">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">{s.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
