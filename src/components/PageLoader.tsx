import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ebookConfig } from '../config/ebookConfig';

export function PageLoader() {
  const [visible, setVisible] = useState(true);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    let settled = false;
    const hide = () => {
      if (settled) return;
      settled = true;
      setVisible(false);
    };

    const minTimer = window.setTimeout(hide, shouldReduceMotion ? 120 : 420);

    if (document.readyState === 'complete') {
      return () => window.clearTimeout(minTimer);
    }

    window.addEventListener('load', hide, { once: true });
    return () => {
      window.clearTimeout(minTimer);
      window.removeEventListener('load', hide);
    };
  }, [shouldReduceMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0.1 : 0.35, ease: 'easeOut' }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FAFBFC] pointer-events-none"
        >
          <motion.img
            src={ebookConfig.brand.logoPath}
            alt={ebookConfig.brand.name}
            animate={
              shouldReduceMotion
                ? undefined
                : { opacity: [0.75, 1, 0.75], scale: [0.97, 1.02, 0.97] }
            }
            transition={
              shouldReduceMotion
                ? undefined
                : { duration: 1.4, repeat: Infinity, ease: 'easeInOut' }
            }
            className="h-20 w-auto object-contain"
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
