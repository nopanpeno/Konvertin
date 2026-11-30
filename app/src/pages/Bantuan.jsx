import { Link } from 'react-router-dom';
import { ArrowUpRight, CircleHelp, FolderOpen, ShieldCheck, UserRound } from 'lucide-react';
import InfoFrame from '@/components/info/InfoFrame';

const TOPICS = [
  [FolderOpen, 'Mulai konversi', 'Dari memilih tool sampai mengunduh hasil, pelajari alur pemrosesan file.', 'Buka cara kerja', '/cara-kerja'],
  [ShieldCheck, 'Pemrosesan & privasi', 'Pahami perbedaan file sumber, metadata riwayat, dan hasil yang disimpan.', 'Baca privasi file', '/privasi-file'],
  [CircleHelp, 'Jawaban cepat', 'Temukan jawaban tentang format, batas file, kualitas, dan unduhan ulang.', 'Buka pertanyaan umum', '/faq'],
  [UserRound, 'Akun & laporan', 'Kirim laporan, lihat tanggapan tim, dan kelola bantuan lewat akunmu.', 'Buka bantuan akun', '/profil#bantuan'],
];

export default function Bantuan() {
  return (
    <InfoFrame eyebrow="Pusat bantuan" title="Ada kendala? Mulai dari sini." intro="Pilih topik yang kamu butuhkan. Setiap panduan punya halaman sendiri supaya lebih fokus dan mudah ditemukan." aside="Bantuan yang tepat.">
      <div className="info-grid">{TOPICS.map(([Icon, title, text, label, path]) => <article key={path} className="info-card"><span className="info-index"><Icon size={22} aria-hidden="true" /></span><h2>{title}</h2><p>{text}</p><Link className="info-link" to={path}>{label}<ArrowUpRight size={16} /></Link></article>)}</div>
      <section className="info-callout"><div><h2>Belum menemukan solusinya?</h2><p>Sertakan nama tool dan pesan kesalahannya saat membuat laporan. Jangan kirim file pribadi atau rahasia.</p></div><Link to="/kontak" className="btn-neu ghost sm">Hubungi kami</Link></section>
    </InfoFrame>
  );
}