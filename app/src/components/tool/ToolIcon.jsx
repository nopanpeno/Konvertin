import { Image, Music, Film, FileText, File, Table, Presentation, Minimize2, Archive, ScanLine, Braces, Code, Globe, BookOpen, Captions, Type, Map, Database, Palette, Box, ShieldCheck, Tags } from 'lucide-react';
const ICONS = { gambar: Image, audio: Music, video: Film, dokumen: FileText, pdf: File, spreadsheet: Table, presentasi: Presentation, kompres: Minimize2, arsip: Archive, teks: ScanLine, data: Braces, kode: Code, web: Globe, ebook: BookOpen, subtitle: Captions, font: Type, geo: Map, database: Database, desain: Palette, tigaD: Box, keamanan: ShieldCheck, metadata: Tags };
export default function ToolIcon({ category, className = '', size = 21 }) {
  const Icon = ICONS[category] || FileText;
  return <Icon size={size} className={className} aria-hidden="true" />;
}