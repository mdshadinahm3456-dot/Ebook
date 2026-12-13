import { Mail, MapPin, Phone } from 'lucide-react';
import { ebookConfig } from '../config/ebookConfig';
import { FooterCornerDecor } from './FloatingDecor';

function SocialIcon({ id }: { id: string }) {
  if (id === 'facebook') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
        <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.5-1.5h1.7V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H7.5v3h2.8v8h3.2z" />
      </svg>
    );
  }
  if (id === 'instagram') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.48 2 12c0 4.24 2.65 7.86 6.39 9.29-.09-.78-.17-1.98.04-2.83.18-.77 1.18-5.01 1.18-5.01s-.3-.6-.3-1.49c0-1.4.81-2.44 1.82-2.44.86 0 1.27.64 1.27 1.41 0 .86-.55 2.15-.83 3.34-.24 1 .5 1.81 1.48 1.81 1.78 0 3.14-1.88 3.14-4.59 0-2.4-1.72-4.08-4.18-4.08-2.85 0-4.52 2.14-4.52 4.35 0 .86.33 1.78.75 2.28.08.1.09.19.07.29-.08.31-.25 1-.28 1.14-.04.18-.15.22-.34.13-1.25-.58-2.03-2.41-2.03-3.88 0-3.16 2.3-6.06 6.62-6.06 3.48 0 6.18 2.48 6.18 5.79 0 3.45-2.18 6.23-5.2 6.23-1.02 0-1.97-.53-2.3-1.15l-.63 2.39c-.23.87-.84 1.97-1.25 2.64.94.29 1.94.45 2.98.45 5.52 0 10-4.48 10-10S17.52 2 12 2z" />
    </svg>
  );
}

interface FooterProps {
  onReturnHome?: () => void;
}

export function Footer({ onReturnHome }: FooterProps = {}) {
  const whatsappUrl = `https://wa.me/${ebookConfig.contact.whatsappNumber}`;

  return (
    <footer className="relative px-6 sm:px-10 lg:px-14 pt-12 pb-16 border-t border-slate-200/70">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {/* Column 1: Uploaded Logo + Tagline + Social Links */}
        <div className="space-y-3">
          <a
            href="#top"
            onClick={(e) => {
              if (onReturnHome) {
                e.preventDefault();
                onReturnHome();
              }
            }}
            className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDAC09] rounded-lg"
          >
            <img
              src={ebookConfig.brand.logoPath}
              alt={`${ebookConfig.brand.name} লোগো`}
              loading="lazy"
              className="h-11 w-auto object-contain"
            />
          </a>
          <p className="text-xs font-medium text-[#0A0E17] max-w-xs">
            {ebookConfig.brand.tagline}
          </p>
          <p className="text-xs leading-relaxed text-slate-500 max-w-xs">
            {ebookConfig.footer.description}
          </p>

          {/* Social Links (Facebook, Instagram, Pinterest) */}
          <div className="flex items-center gap-2.5 pt-1">
            {ebookConfig.brand.socialLinks.map((social) => (
              <a
                key={social.id}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${ebookConfig.brand.name} ${social.label}`}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0A0E17] shadow-2xs transition-colors hover:border-[#FDAC09] hover:bg-[#FDAC09] hover:text-[#0A0E17] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDAC09]"
              >
                <SocialIcon id={social.id} />
              </a>
            ))}
          </div>
        </div>

        {/* Column 2: Quick Links */}
        <div>
          <h3 className="text-sm font-bold text-[#0A0E17] mb-3">
            {ebookConfig.footer.linksColumnTitle}
          </h3>
          <ul className="space-y-2.5 text-xs text-slate-500">
            {ebookConfig.footer.linksColumn.map((item) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  onClick={() => {
                    if (onReturnHome) onReturnHome();
                  }}
                  className="hover:text-[#0A0E17] hover:underline decoration-[#FDAC09] underline-offset-4 transition-colors"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 3: Policies & Help */}
        <div>
          <h3 className="text-sm font-bold text-[#0A0E17] mb-3">
            {ebookConfig.footer.policiesColumnTitle}
          </h3>
          <ul className="space-y-2.5 text-xs text-slate-500">
            {ebookConfig.footer.policiesColumn.map((item) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  onClick={() => {
                    if (onReturnHome) onReturnHome();
                  }}
                  className="hover:text-[#0A0E17] hover:underline decoration-[#FDAC09] underline-offset-4 transition-colors"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 4: Contact */}
        <div>
          <h3 className="text-sm font-bold text-[#0A0E17] mb-3">
            {ebookConfig.footer.contactColumnTitle}
          </h3>
          <ul className="space-y-2.5 text-xs text-slate-500">
            <li>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:text-[#0A0E17] transition-colors"
              >
                <Phone className="h-3.5 w-3.5 text-[#D97706] shrink-0" aria-hidden="true" />
                <span className="tabular-nums">{ebookConfig.contact.phoneDisplay}</span>
              </a>
            </li>
            <li>
              <a
                href={`mailto:${ebookConfig.contact.email}`}
                className="inline-flex items-center gap-2 hover:text-[#0A0E17] transition-colors"
              >
                <Mail className="h-3.5 w-3.5 text-[#D97706] shrink-0" aria-hidden="true" />
                <span className="break-all">{ebookConfig.contact.email}</span>
              </a>
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-[#D97706] shrink-0" aria-hidden="true" />
              <span>{ebookConfig.contact.address}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-10 pt-6 border-t border-slate-200/70 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-xs text-slate-500 text-center sm:text-left">
          {ebookConfig.footer.copyright}
        </p>
      </div>

      {/* Floating Decorative Object in bottom-right corner */}
      <div className="hidden sm:block absolute -bottom-4 right-6">
        <FooterCornerDecor />
      </div>
    </footer>
  );
}
