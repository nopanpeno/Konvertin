import { useEffect, useState } from 'react';

const PAIRS = [['HEIC','JPG'],['JPG','PNG'],['PNG','JPG'],['WEBP','JPG'],['JPG','WEBP'],['WAV','MP3'],['M4A','MP3'],['FLAC','MP3'],['PDF','Word'],['Word','PDF'],['PowerPoint','PDF'],['Excel','PDF'],['PDF','TXT'],['Word','TXT'],['Gambar','PDF'],['Word','ODT'],['Word','MARKDOWN'],['TXT','Word'],['Excel','ODS'],['Excel','CSV'],['CSV','Excel'],['POWERPOINT','ODP'],['POWERPOINT','TXT']];
const FROM = [...new Set(PAIRS.map(pair => pair[0]))];
const TO = [...new Set(PAIRS.map(pair => pair[1]))];

export default function FormatSwap() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => setIndex(i => (i + 1) % PAIRS.length), 1800);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="hero-conversion">
      <span className="hero-conversion-label">PILIHAN FORMAT</span>
      <div className="swap" aria-label="Contoh format yang didukung">
        <b className="slot">{FROM.map(word => <span key={word} className={word === PAIRS[index][0] ? 'on' : ''}>{word}</span>)}</b>
        <span className="swap-arrow" aria-hidden="true">→</span>
        <b className="slot">{TO.map(word => <span key={word} className={word === PAIRS[index][1] ? 'on' : ''}>{word}</span>)}</b>
      </div>
    </div>
  );
}