'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import type { CaseFrame } from './types';

interface CaseMediaProps {
  frame: CaseFrame;
  sizes: string;
  className?: string;
  eager?: boolean;
  /** Videos play only while true (the active, visible frame); images ignore it. */
  playing?: boolean;
}

/**
 * Fills its (relative) parent with a frame's media. Images go through next/image (animated
 * GIF/WebP are passed through unoptimized by Next); videos are muted, looping and inline,
 * and only play while `playing`, so off-screen and inactive copies cost nothing.
 */
export default function CaseMedia({ frame, sizes, className = '', eager = false, playing = false }: CaseMediaProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (playing) video.play().catch(() => {});
    else video.pause();
  }, [playing]);

  if (frame.media === 'video') {
    return (
      <video
        ref={videoRef}
        src={frame.src}
        poster={frame.poster}
        muted
        loop
        playsInline
        preload={eager ? 'metadata' : 'none'}
        aria-label={frame.title}
        className={`absolute inset-0 h-full w-full ${className}`}
      />
    );
  }
  return <Image src={frame.src} alt={frame.title} fill sizes={sizes} loading={eager ? 'eager' : 'lazy'} draggable={false} className={className} />;
}
