import { useState } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { ebookConfig } from '../config/ebookConfig';

interface FaqAndCtaSectionProps {
  onOrderClick: () => void;
}

export function FaqAndCtaSection({ onOrderClick }: FaqAndCtaSectionProps) {
  const [openId, setOpenId] = useState<string>(ebookConfig.faq.items[0].id);

  return (
    <>
      {/* 8. FAQ ACCORDION */}
      <section id="faq" className="px-6 sm:px-10 lg:px-14 py-12 lg:py-16">
        <div className="mx-auto max-w-3xl">
          <div className="text-center mb-8">
            <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B193C]">
              FAQ
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-[#0A0E17]">
              {ebookConfig.faq.heading}
            </h2>
          </div>

          <div className="space-y-3">
            {ebookConfig.faq.items.map((item) => {
              const isOpen = openId === item.id;
              return (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white shadow-[0_10px_28px_rgba(15,23,42,0.04)] overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenId(isOpen ? '' : item.id)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left font-semibold text-[#0A0E17] hover:bg-slate-50/70 transition-colors cursor-pointer"
                  >
                    <span className="text-sm sm:text-base">{item.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#0B193C]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 pt-1 text-sm leading-relaxed text-slate-500 border-t border-slate-100">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. "LET'S TALK." STYLE CTA BAR */}
      <section className="px-6 sm:px-10 lg:px-14 py-10 lg:py-14">
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <p className="font-display text-xs font-bold uppercase tracking-[0.18em] text-slate-400">
                {ebookConfig.ctaBanner.eyebrow}
              </p>
              <h2 className="mt-2 text-3xl sm:text-5xl font-bold tracking-tight text-[#0A0E17]">
                {ebookConfig.ctaBanner.heading}
              </h2>
            </div>

            <button
              type="button"
              onClick={onOrderClick}
              className="inline-flex items-center justify-center gap-3 self-start sm:self-auto rounded-full bg-[#0A0E17] px-8 py-4 text-sm sm:text-base font-semibold text-white shadow-[0_14px_30px_rgba(10,14,23,0.22)] transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{ebookConfig.ctaBanner.buttonLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <hr className="my-7 border-slate-200/80" />

          <p className="max-w-2xl text-sm leading-relaxed text-slate-500">
            {ebookConfig.ctaBanner.subtext}
          </p>
        </div>
      </section>
    </>
  );
}
