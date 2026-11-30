import Logo from '@/components/Logo';

export default function HeroVisual() {
  return (
    <div className="hero-visual" aria-hidden="true">
      <div className="hero-visual-glow" />
      <div className="hero-orbit hero-orbit-back" />
      <div className="hero-orbit hero-orbit-front" />
      <div className="hero-brand"><Logo lockup={false} className="hero-brand-mark" /></div>
      <div className="hero-file-card hero-file-doc">
        <span className="hero-file-icon">DOC</span>
        <span><strong>Dokumen</strong><small>Siap dikonversi</small></span>
        <span className="hero-file-check">✓</span>
      </div>
      <div className="hero-file-card hero-file-image">
        <span className="hero-file-icon">IMG</span>
        <span><strong>Gambar</strong><small>JPG · PNG · WEBP</small></span>
      </div>
      <div className="hero-format-chip hero-chip-top">XLSX <span>→</span> CSV</div>
      <div className="hero-format-chip hero-chip-bottom">WAV <span>→</span> MP3</div>
      <span className="hero-spark hero-spark-one" />
      <span className="hero-spark hero-spark-two" />
    </div>
  );
}