import StudioLogo from './StudioLogo.jsx';
import QRImage from './QRImage.jsx';
import { folderUrl } from '../utils/drive.js';
import LangSwitch from './LangSwitch.jsx';
import { formatDate } from '../utils/share.js';
import { useI18n } from '../i18n/index.jsx';

/**
 * หน้าปกของแกลลอรี่: รูปปก + ชื่อสตูดิโอ + ชื่องาน + วันที่ + ช่องทางติดต่อ
 * (เบอร์โทรแสดงเป็นตัวเลข, Line แสดงเป็น QR Code ที่แตะเพื่อแอดได้ด้วย)
 */
export default function Hero({ studio, payload, coverSrc, coverFallback, onView, onDownload }) {
  const { t, lang } = useI18n();
  const telHref = studio.phone ? `tel:${studio.phone.replace(/[^0-9+]/g, '')}` : '';
  const lineUrl = studio.lineUrl || (studio.lineId ? `https://line.me/ti/p/~${studio.lineId}` : '');
  const hasContact = Boolean(telHref || lineUrl || studio.facebookUrl || studio.instagramUrl);

  const chip =
    'inline-flex max-w-full items-center gap-1.5 truncate rounded-full border border-gold-500/40 px-3 py-1.5 text-xs text-gold-300 transition hover:bg-gold-500/10';

  return (
    <section className="relative flex min-h-[100svh] w-full items-end justify-center overflow-hidden bg-cocoa-950">
      {coverSrc && (
        <img
          src={coverSrc}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover"
          onError={(e) => {
            if (coverFallback && e.currentTarget.src !== coverFallback) e.currentTarget.src = coverFallback;
          }}
        />
      )}
      <div className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] z-20">
        <LangSwitch />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-cocoa-950 via-cocoa-950/70 via-50% to-cocoa-950/0" />

      <div className="relative z-10 w-full max-w-md px-5 pb-8 pt-28 text-center">
        <StudioLogo studio={studio} size="lg" />
        <div className="mx-auto my-4 h-px w-14 bg-gold-500/60" />
        <h1 className="font-serif text-3xl font-medium leading-snug text-ivory md:text-4xl">{payload.n}</h1>
        {payload.d && <p className="mt-2 text-sm tracking-widest text-gold-300">{formatDate(payload.d, lang)}</p>}

        {/* ช่องทางติดต่อ */}
        {hasContact && (
          <div className="mt-6 flex items-center gap-4 rounded-2xl border border-gold-500/30 bg-cocoa-900/70 p-4 text-left backdrop-blur-md">
            {lineUrl && (
              <a href={lineUrl} target="_blank" rel="noreferrer" className="shrink-0 text-center" aria-label={t('hero.addLine')}>
                <QRImage value={lineUrl} size={104} />
                <span className="mt-1.5 block text-[10px] leading-tight text-ivory/60">
                  {t('hero.scan1')}
                  <br />
                  {t('hero.scan2')}
                </span>
              </a>
            )}

            <div className="min-w-0 flex-1 space-y-2.5">
              {telHref && (
                <div>
                  <p className="text-[10px] uppercase tracking-[0.25em] text-gold-500">{t('hero.call')}</p>
                  <a href={telHref} className="block text-xl font-medium tracking-wide text-ivory">
                    {studio.phone}
                  </a>
                </div>
              )}
              {studio.lineId && (
                <div>
                  <p className="text-[10px] uppercase tracking-[0.25em] text-gold-500">Line ID</p>
                  <p className="truncate text-sm text-ivory/90">{studio.lineId}</p>
                </div>
              )}
              {(studio.facebookUrl || studio.instagramUrl) && (
                <div className="flex flex-wrap gap-2">
                  {studio.facebookUrl && (
                    <a href={studio.facebookUrl} target="_blank" rel="noreferrer" className={chip}>
                      📘 {studio.facebookName || 'Facebook'}
                    </a>
                  )}
                  {studio.instagramUrl && (
                    <a href={studio.instagramUrl} target="_blank" rel="noreferrer" className={chip}>
                      📷 Instagram
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button className="btn-gold col-span-2" onClick={onView}>
            {t('hero.view')}
          </button>
          <button className="btn-outline bg-cocoa-900/50 backdrop-blur" onClick={onDownload}>
            {t('hero.download')}
          </button>
          <a href={folderUrl(payload.f)} target="_blank" rel="noreferrer" className="btn-outline bg-cocoa-900/50 backdrop-blur">
            📂 Google Drive
          </a>
        </div>
      </div>
    </section>
  );
}
