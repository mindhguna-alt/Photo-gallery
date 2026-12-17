import defaultStudio from '../config/studioConfig.js';
import StudioLogo from './StudioLogo.jsx';
import QRImage from './QRImage.jsx';

export default function Footer({ pageUrl, studio = defaultStudio }) {
  const c = studio;
  const telHref = c.phone ? `tel:${c.phone.replace(/[^0-9+]/g, '')}` : '';

  return (
    <footer className="mt-16 px-4 pb-12">
      <div className="mx-auto max-w-3xl rounded-3xl border border-gold-500/30 bg-gradient-to-b from-cocoa-800 to-cocoa-900 p-6 text-center md:p-10">
        <p className="text-[11px] uppercase tracking-[0.4em] text-gold-500">Photographed by</p>
        <div className="mt-4">
          <StudioLogo studio={c} size="lg" />
        </div>

        <div className="mx-auto my-6 h-px w-16 bg-gold-500/50" />

        <div className="flex flex-col items-center gap-8 md:flex-row md:justify-between md:text-left">
          <div className="w-full space-y-3 md:max-w-xs">
            {c.lineUrl && (
              <a href={c.lineUrl} target="_blank" rel="noreferrer" className="btn-gold w-full">
                💬 แอด Line {c.lineId || ''}
              </a>
            )}
            {c.facebookUrl && (
              <a href={c.facebookUrl} target="_blank" rel="noreferrer" className="btn-outline w-full">
                📘 {c.facebookName || 'Facebook'}
              </a>
            )}
            {c.instagramUrl && (
              <a href={c.instagramUrl} target="_blank" rel="noreferrer" className="btn-outline w-full">
                📷 Instagram
              </a>
            )}
            {telHref && (
              <a href={telHref} className="btn-outline w-full">
                📞 โทร {c.phone}
              </a>
            )}
          </div>

          <div className="flex flex-col items-center">
            <QRImage value={pageUrl} size={150} />
            <p className="mt-2 text-xs text-ivory/50">สแกนเพื่อเปิดแกลลอรี่นี้</p>
          </div>
        </div>
      </div>
      <p className="mt-6 text-center text-[11px] tracking-widest text-ivory/30">
        © {new Date().getFullYear()} {c.studioName}
      </p>
    </footer>
  );
}
