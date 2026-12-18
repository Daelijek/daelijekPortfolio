/**
 * Static depth behind the first screen: a wide, faint accent glow that fades out before the
 * text-heavy sections. The moving layer is the site-wide particle field, which runs in its
 * calm mode on case-study pages (see ParticlesCanvas).
 */
export default function CaseBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[120vh]"
      style={{
        background: 'radial-gradient(70% 55% at 75% 0%, color-mix(in srgb, var(--accent-color) 9%, transparent) 0%, transparent 70%)',
      }}
    />
  );
}
