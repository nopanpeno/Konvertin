import SectionHeading from '@/components/home/SectionHeading';

const STEPS = [
  ['↥', 'Masukkan file', 'Tarik file ke area upload atau pilih dari perangkat. Bisa sampai 10 file sekaligus.'],
  ['⇄', 'Pilih format', 'Pilih hasil yang kamu butuhkan dan sesuaikan opsi yang tersedia.'],
  ['↓', 'Unduh hasil', 'Ambil file hasil satu per satu atau unduh sekaligus sebagai ZIP.'],
];

export default function Steps() {
  return (
    <section className="block" id="cara-kerja">
      <div className="wrap home-section-wrap">
        <SectionHeading number="02" kicker="ALUR SEDERHANA" title="Tiga langkah" intro="Dari file awal sampai hasil siap diunduh, tanpa alur yang berbelit." />
        <ol className="steps">
          {STEPS.map(([icon, title, text], index) => <li key={title}>
            <span className="step-icon" aria-hidden="true">{icon}</span>
            <span className="step-label">LANGKAH 0{index + 1}</span><h3>{title}</h3><p>{text}</p>
          </li>)}
        </ol>
      </div>
    </section>
  );
}