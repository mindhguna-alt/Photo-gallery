import { useEffect } from 'react';
import QRImage, { useQrDataUrl, downloadDataUrl } from './QRImage.jsx';
import { useI18n } from '../i18n/index.jsx';

export default function QRModal({ url, title, onClose }) {
  const png = useQrDataUrl(url);
  const { t } = useI18n();

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl border border-gold-500/30 bg-cocoa-800 p-6 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="font-serif text-xl text-gold-300">{t('qr.title')}</p>
        {title && <p className="mt-1 text-sm text-ivory/60">{title}</p>}
        <div className="mt-5 flex justify-center">
          <QRImage value={url} size={240} />
        </div>
        <div className="mt-6 flex gap-3">
          <button
            className="btn-outline flex-1"
            onClick={() => png && downloadDataUrl(png, 'gallery-qr.png')}
          >
            {t('qr.download')}
          </button>
          <button className="btn-gold flex-1" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
