import { Link } from 'react-router-dom';
import SectionHeading from '@/components/home/SectionHeading';
import { CATEGORIES, TOOLS } from '@/data/tools';

const NOTES = {
  gambar: 'Konversi, kompres, resize, dan hapus latar. Transparansi tidak tersedia pada JPG; resolusi AI mengikuti paket.',
  audio: 'Mesin media dimuat pada pemakaian pertama. Bitrate tidak berlaku untuk keluaran WAV dan FLAC.',
  video: 'Ekstraksi audio dan transkode video. Biarkan tab terbuka; durasi proses bergantung pada perangkat.',
  dokumen: 'Konversi berbasis teks; gambar, tabel kompleks, dan tata letak asli tidak selalu dipertahankan.',
  pdf: 'Gabung, pisah, gambar ke PDF, dan ekstraksi teks. PDF berpassword dan OCR scan belum didukung.',
  spreadsheet: 'Ekspor tabel. Sebagian tool memakai lembar pertama; rumus memakai nilai tersimpan terakhir.',
  presentasi: 'Ekstraksi teks slide. Animasi, gambar, dan tata letak slide tidak selalu disalin.',
  kompres: 'Efisiensi hasil bergantung pada file sumber. Kompresi PDF dan dokumen tidak menjamin ukuran lebih kecil.',
  arsip: 'ZIP tanpa password; ekstraksi maksimal 50 file pertama. Pembuatan ZIP menerima maksimal 10 file.',
  teks: 'Ekstraksi teks yang sudah ada. Bukan pengenalan teks dari gambar atau PDF scan.',
  data: 'Konversi data terstruktur. Header, pemisah, dan struktur masukan mengikuti catatan tiap tool.',
  kode: 'JSON dirapikan atau diringkas tanpa mengubah data. Masukan harus valid.',
  web: 'Konversi HTML, Markdown, dan teks sederhana. Tidak menjamin gaya dan layout identik.',
  ebook: 'Ekstraksi teks e-book yang didukung, tanpa mempertahankan gambar dan gaya halaman.',
  subtitle: 'Konversi waktu dan teks subtitle. Gaya dan posisi khusus dapat dihilangkan.',
  metadata: 'Informasi file atau pembersihan metadata gambar melalui penyimpanan ulang.',
  keamanan: 'Perhitungan hash lokal untuk memeriksa kesamaan isi file, bukan pemindaian virus.',
  tigaD: 'Konversi geometri model yang didukung. Material dan tekstur tidak selalu ikut tersalin.',
};
const ROWS = CATEGORIES.map(category => {
  const tools = TOOLS.filter(tool => !tool.server && tool.cat === category.id);
  if (!tools.length) return null;
  const limits = tools.map(tool => tool.maxMB), min = Math.min(...limits), max = Math.max(...limits);
  const formats = [...new Set(tools.flatMap(tool => (tool.accept || '').split(',')).filter(Boolean).map(ext => ext.replace('.', '').toUpperCase()))];
  return { ...category, size: min === max ? `${max} MB` : `${min}–${max} MB`, formats: formats.length > 12 ? `${formats.slice(0, 12).join(', ')} + lainnya` : formats.join(', '), note: NOTES[category.id] || 'Periksa format dan catatan penggunaan pada halaman tool.' };
}).filter(Boolean);

export default function Limits() {
  return (
    <section className="block" id="batas"><div className="wrap home-section-wrap">
      <SectionHeading number="02" kicker="PANDUAN PAKAI" title="Batas penggunaan" intro="Batas mengikuti jenis file, tool, dan paket akun. Berikut rincian untuk tool browser yang sudah tersedia."><span className="limit-badge"><span />Batas saat ini</span></SectionHeading>
      <div className="table-scroll"><table><thead><tr><th>Jenis file</th><th>Batas per file*</th><th>Format masuk</th><th>Catatan penggunaan</th></tr></thead><tbody>{ROWS.map(row => <tr key={row.id}><td><Link to={`/kategori/${row.id}`} className="underline underline-offset-4">{row.label}</Link></td><td className="mono">{row.size}</td><td className="text-xs leading-relaxed">{row.formats}</td><td className="min-w-64">{row.note}</td></tr>)}</tbody></table></div>
      <p className="text-xs text-muted-foreground mt-5 leading-relaxed">*Rentang menunjukkan variasi batas antar-tool, bukan ukuran yang dijamin untuk semua file. Maksimal 10 file per proses; batas yang lebih kecil antara tool dan paket akun berlaku. Tool berlabel “Segera” belum termasuk dalam tabel ini.</p>
    </div></section>
  );
}