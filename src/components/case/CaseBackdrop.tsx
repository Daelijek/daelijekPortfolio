/**
 * Living background of a case study, in the active theme's accent: two wide glows that drift
 * slowly behind the whole page. The flying nodes above them are the site-wide particle field,
 * which runs in its calm mode here (see ParticlesCanvas). Gradients moved by transform only,
 * so the drift costs no repaint; it stops for reduced motion.
 */
export default function CaseBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="case-glow case-glow-a" />
      <div className="case-glow case-glow-b" />
    </div>
  );
}
