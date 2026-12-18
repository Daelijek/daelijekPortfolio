'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { useThemeAudio } from '@/context/ThemeAudioContext';

interface SoundLinkProps {
  href: string;
  className?: string;
  children: ReactNode;
  /** Opens in a new tab (live site, repository). */
  external?: boolean;
  'aria-labelledby'?: string;
}

/** Link with the site's hover/click sounds, so server components can stay server components. */
export default function SoundLink({ href, className, children, external, ...aria }: SoundLinkProps) {
  const { playHover, playClick } = useThemeAudio();

  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" onMouseEnter={playHover} onClick={playClick} className={className} {...aria}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} onMouseEnter={playHover} onClick={playClick} className={className} {...aria}>
      {children}
    </Link>
  );
}
