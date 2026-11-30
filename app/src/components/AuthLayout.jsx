import React from "react";
import Logo from '@/components/Logo';
import SiteHeader from '@/components/SiteHeader';

const CHIPS = ['PDF', 'JPG', 'PNG', 'MP3', 'WEBP', 'DOCX', 'WAV', 'HEIC', '⇄', 'FLAC', 'SVG', 'GIF'];

export default function AuthLayout({ icon: Icon, title, subtitle, footer, children }) {
  return (
    <div className="min-h-screen flex flex-col bg-secondary relative overflow-hidden auth-stage">
      <div className="konvertin-shell"><SiteHeader /></div>
      <div className="auth-blobs" aria-hidden="true">
        <i className="b1" /><i className="b2" /><i className="b3" />
      </div>
      <div className="auth-chips" aria-hidden="true">
        {CHIPS.map((c, i) => <span key={c} className={`chip c${i}`}>{c}</span>)}
      </div>
      <div className="flex-1 flex items-center justify-center px-4 py-12 relative">
        <div className="auth-rings" aria-hidden="true">
          <i className="r1" /><i className="r2" />
        </div>
        <div className="w-full max-w-md relative z-10">
          <div className="text-center mb-10">
            <div className="inline-block mb-5 auth-logo-float"><Logo lockup /></div>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{title}</h1>
            {subtitle && <p className="text-muted-foreground mt-2">{subtitle}</p>}
          </div>
          <div className="auth-card bg-card border-[3px] border-ink shadow-neu p-8">
            {children}
          </div>
          {footer && <p className="text-center text-sm text-muted-foreground mt-6">{footer}</p>}
        </div>
      </div>
    </div>
  );
}