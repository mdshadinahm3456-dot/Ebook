import { useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Compass,
  Home,
  List,
  Search,
  Sparkles,
  Type,
  User,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ebookConfig } from '../config/ebookConfig';

export function DeviceMockups() {
  const [coverFailed, setCoverFailed] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="relative flex items-center justify-center py-4">
      {/* Overlapping Phone 1: Library & Chapter List Screen */}
      <motion.div
        animate={
          shouldReduceMotion
            ? undefined
            : { y: [-6, 6, -6] }
        }
        transition={
          shouldReduceMotion
            ? undefined
            : { duration: 6, repeat: Infinity, ease: 'easeInOut' }
        }
        className="relative z-10 w-[180px] sm:w-[225px] rounded-[34px] bg-[#0A0E17] p-2.5 shadow-[0_26px_56px_rgba(11,25,60,0.22)] -mr-6 sm:-mr-8 -translate-y-4"
      >
        <div className="rounded-[26px] bg-[#FAFBFC] p-3 sm:p-3.5 min-h-[370px] sm:min-h-[420px] flex flex-col justify-between overflow-hidden">
          <div>
            {/* Dynamic Notch */}
            <div className="mx-auto mb-3 h-3 w-14 rounded-full bg-slate-900" aria-hidden="true" />

            {/* Book Cover + Title Header Card */}
            <div className="flex items-center gap-2.5 rounded-2xl bg-white p-2.5 shadow-[0_8px_20px_rgba(15,23,42,0.06)]">
              <div className="h-14 w-10 shrink-0 overflow-hidden rounded-lg bg-[#0B193C]">
                {!coverFailed ? (
                  <img
                    src={ebookConfig.book.coverArtworkImage}
                    alt={`${ebookConfig.book.shortTitle} কভার`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={() => setCoverFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#06B6D4]">
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold text-[#0B193C]">
                  {ebookConfig.book.format}
                </p>
                <h3 className="truncate text-xs font-bold text-[#0A0E17]">
                  {ebookConfig.book.shortTitle}
                </h3>
                <p className="text-[10px] text-slate-400">
                  {ebookConfig.book.edition}
                </p>
              </div>
            </div>

            {/* Chapter List */}
            <p className="mt-3 mb-1.5 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              অধ্যায় তালিকা
            </p>
            <div className="space-y-1.5">
              {ebookConfig.readAnyDevice.phoneLeftChapters.map((ch) => (
                <div
                  key={ch.num}
                  className="flex items-center justify-between gap-2 rounded-xl bg-white p-2 shadow-[0_4px_12px_rgba(15,23,42,0.04)]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#0B193C] text-[9px] font-bold text-white tabular-nums">
                      {ch.num}
                    </span>
                    <span className="truncate text-[10px] font-semibold text-[#0A0E17]">
                      {ch.title}
                    </span>
                  </div>
                  <span className="text-[9px] text-slate-400 shrink-0 tabular-nums">
                    {ch.pages}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Reference-style Black Bottom Nav */}
          <div
            aria-hidden="true"
            className="mt-3 flex items-center justify-around rounded-2xl bg-[#0A0E17] px-3 py-2.5 text-slate-400 shadow-md"
          >
            <Home className="h-3.5 w-3.5 text-white" />
            <Compass className="h-3.5 w-3.5" />
            <Search className="h-3.5 w-3.5" />
            <User className="h-3.5 w-3.5" />
          </div>
        </div>
      </motion.div>

      {/* Overlapping Phone 2: Reading Screen (floats in opposite direction) */}
      <motion.div
        animate={
          shouldReduceMotion
            ? undefined
            : { y: [6, -6, 6] }
        }
        transition={
          shouldReduceMotion
            ? undefined
            : { duration: 6, repeat: Infinity, ease: 'easeInOut' }
        }
        className="relative z-20 w-[180px] sm:w-[225px] rounded-[34px] bg-[#0A0E17] p-2.5 shadow-[0_28px_60px_rgba(11,25,60,0.28)] translate-y-6"
      >
        <div className="rounded-[26px] bg-white p-3 sm:p-4 min-h-[370px] sm:min-h-[420px] flex flex-col justify-between">
          <div>
            {/* Dynamic Notch */}
            <div className="mx-auto mb-3 h-3 w-14 rounded-full bg-slate-900" aria-hidden="true" />

            <div className="flex items-center justify-between text-[10px] font-semibold text-[#0B193C] pb-2 border-b border-slate-100">
              <span>{ebookConfig.readAnyDevice.phoneRightExcerpt.chapter}</span>
              <span className="text-slate-400 tabular-nums">
                {ebookConfig.readAnyDevice.phoneRightExcerpt.pageNumber}
              </span>
            </div>

            <div className="mt-3 rounded-2xl bg-[#0B193C] p-3.5 text-white shadow-sm">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold text-[#06B6D4]">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>কাজের ফর্মুলা</span>
              </div>
              <h3 className="mt-1.5 text-sm font-bold text-[#FACC15]">
                {ebookConfig.readAnyDevice.phoneRightExcerpt.heading}
              </h3>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-200">
                {ebookConfig.readAnyDevice.phoneRightExcerpt.body}
              </p>
            </div>

            <div className="mt-3 rounded-xl bg-[#F5F7FA] p-3 text-[10.5px] leading-relaxed text-slate-600">
              {ebookConfig.readAnyDevice.phoneRightExcerpt.tip}
            </div>
          </div>

          {/* Black Bottom Reading Toolbar */}
          <div className="mt-3 space-y-2">
            <div className="flex items-center justify-between px-1 text-[9px] text-slate-400 tabular-nums">
              <span>পড়া অগ্রগতি</span>
              <span>২১%</span>
            </div>
            <div className="h-1 w-full rounded-full bg-slate-100 overflow-hidden">
              <div className="h-full w-1/4 rounded-full bg-[#0B193C]" />
            </div>
            <div
              aria-hidden="true"
              className="flex items-center justify-around rounded-2xl bg-[#0A0E17] px-3 py-2.5 text-slate-400 shadow-md"
            >
              <List className="h-3.5 w-3.5" />
              <Type className="h-3.5 w-3.5 text-white" />
              <Bookmark className="h-3.5 w-3.5" />
              <BookOpen className="h-3.5 w-3.5" />
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
