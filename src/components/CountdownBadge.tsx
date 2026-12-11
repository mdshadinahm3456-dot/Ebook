import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { ebookConfig, toBengaliDigits } from '../config/ebookConfig';

export function CountdownBadge() {
  const [secondsLeft, setSecondsLeft] = useState(
    ebookConfig.countdown.durationMinutes * 60,
  );

  useEffect(() => {
    if (!ebookConfig.countdown.enabled) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : ebookConfig.countdown.durationMinutes * 60));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!ebookConfig.countdown.enabled) return null;

  const hours = Math.floor(secondsLeft / 3600);
  const mins = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;

  const pad = (n: number) => toBengaliDigits(String(n).padStart(2, '0'));

  return (
    <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
      <Clock className="h-3.5 w-3.5 text-[#E11D48]" aria-hidden="true" />
      <span>{ebookConfig.countdown.label}:</span>
      <span className="font-bold text-[#0A0E17] tabular-nums">
        {pad(hours)}:{pad(mins)}:{pad(secs)}
      </span>
    </div>
  );
}
