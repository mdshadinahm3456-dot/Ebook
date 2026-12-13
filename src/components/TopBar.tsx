import { ShoppingBag } from 'lucide-react';
import { ebookConfig, toBengaliDigits } from '../config/ebookConfig';

interface TopBarProps {
  selectedCount: number;
  onOrderClick: () => void;
  isConfirmationView?: boolean;
  onReturnHome?: () => void;
}

export function TopBar({
  selectedCount,
  onOrderClick,
  isConfirmationView = false,
  onReturnHome,
}: TopBarProps) {
  return (
    <header className="flex items-center justify-between gap-8 px-6 sm:px-10 lg:px-14 pt-5 pb-4">
      {/* Zone 1: Uploaded PorteBoi logo linking to top of page */}
      <a
        href="#top"
        onClick={(e) => {
          if (isConfirmationView && onReturnHome) {
            e.preventDefault();
            onReturnHome();
          }
        }}
        aria-label={`${ebookConfig.brand.name} — হোমে ফিরুন`}
        className="flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDAC09] rounded-lg"
      >
        <img
          src={ebookConfig.brand.logoPath}
          alt={`${ebookConfig.brand.name} (${ebookConfig.brand.banglaName})`}
          className="h-10 sm:h-11 w-auto object-contain"
        />
      </a>

      {/* Zone 2: Concise single-line text nav links */}
      <nav
        aria-label="প্রধান নেভিগেশন"
        className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
      >
        {ebookConfig.brand.navLinks.map((link) => (
          <a
            key={link.href}
            href={link.href}
            onClick={() => {
              if (isConfirmationView && onReturnHome) {
                onReturnHome();
              }
            }}
            className="whitespace-nowrap shrink-0 hover:text-[#0A0E17] transition-colors underline-offset-4 hover:underline decoration-[#FDAC09] decoration-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDAC09] rounded"
          >
            {link.label}
          </a>
        ))}
      </nav>

      {/* Zone 3: Black rounded-square cart/order icon with logo-amber badge */}
      <button
        type="button"
        onClick={() => {
          if (isConfirmationView && onReturnHome) {
            onReturnHome();
            return;
          }
          onOrderClick();
        }}
        aria-label={isConfirmationView ? 'হোমপেজে ফিরে যান' : 'অর্ডার ফর্মে যান'}
        className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0A0E17] text-white shadow-[0_10px_24px_rgba(10,14,23,0.22)] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDAC09]"
      >
        <ShoppingBag className="h-5 w-5" aria-hidden="true" />
        <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FDAC09] px-1 text-[11px] font-bold text-[#0A0E17] shadow-sm tabular-nums">
          {toBengaliDigits(selectedCount)}
        </span>
      </button>
    </header>
  );
}
