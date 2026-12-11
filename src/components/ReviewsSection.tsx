import { useState } from 'react';
import { ArrowRight, Star } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ebookConfig } from '../config/ebookConfig';
import { Lightbox } from './Lightbox';
import { ReviewGrid } from './ReviewGrid';
import { TestimonialCarousel } from './TestimonialCarousel';

interface ReviewsSectionProps {
  onOrderClick?: () => void;
}

export function ReviewsSection({ onOrderClick }: ReviewsSectionProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const reviewImages = ebookConfig.reviews.reviewImages;

  const handleOrder = () => {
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
    <section id="reviews" className="px-6 sm:px-10 lg:px-14 py-14 lg:py-20">
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        className="mb-10 max-w-2xl"
      >
        <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B193C]">
          READER FEEDBACK
        </p>
        <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-[#0A0E17]">
          {ebookConfig.reviews.heading}
        </h2>
        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-sm text-slate-500">
          <span className="inline-flex items-center gap-1 font-semibold text-[#0A0E17] tabular-nums">
            <Star className="h-4 w-4 fill-[#FACC15] text-[#FACC15]" aria-hidden="true" />
            {ebookConfig.reviews.ratingText}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-medium text-slate-600 tabular-nums">
            {ebookConfig.reviews.readerCountText}
          </span>
          <span aria-hidden="true">·</span>
          <span>{ebookConfig.reviews.subheading}</span>
        </div>
      </motion.div>

      {/* 12 Review Screenshot Slots in Masonry Grid */}
      <ReviewGrid
        items={reviewImages}
        onSelect={(idx) => setLightboxIndex(idx)}
      />

      {/* Written Testimonial Carousel (5 reviews, 5s auto-slide, pause on hover) */}
      <TestimonialCarousel items={ebookConfig.reviews.testimonials} />

      {/* Black CTA Pill after Reviews */}
      <div className="mt-10 flex justify-center">
        <button
          type="button"
          onClick={handleOrder}
          className="inline-flex items-center justify-center gap-3 rounded-full bg-[#0A0E17] px-8 py-4 text-sm sm:text-base font-semibold text-white shadow-[0_14px_30px_rgba(10,14,23,0.22)] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#0B193C] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]"
        >
          <span>{ebookConfig.hero.ctaLabel}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Lightbox Modal */}
      <Lightbox
        items={reviewImages}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onPrev={() =>
          setLightboxIndex((prev) =>
            prev === null ? null : (prev - 1 + reviewImages.length) % reviewImages.length,
          )
        }
        onNext={() =>
          setLightboxIndex((prev) =>
            prev === null ? null : (prev + 1) % reviewImages.length,
          )
        }
      />
    </section>
  );
}
