'use client';

import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

/**
 * One quiet entrance per section: a short fade-up, played once.
 * Not used above the fold, so the title and first screen paint immediately (LCP).
 */
export default function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
