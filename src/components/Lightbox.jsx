import { useCallback, useEffect, useRef } from 'react';
import { thumbUrl, fallbackFileImage } from '../utils/drive.js';
import { useI18n } from '../i18n/index.jsx';

export default function Lightbox({ images, index, onClose, onChange, onDownload, busyId }) {
  const touch = useRef({ x: 0, y: 0 });
  const { t } = useI18n();
  const file = images[index];

  const prev = useCallback(() => onChange((index - 1 + images.length) % images.length), [index, images.length, onChange]);
  const next = useCallback(() => onChange((index + 1) % images.length), [index, images.length, onChange]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [prev, next, onClose]);

  // โหลดรูปถัดไป/ก่อนหน้าไว้ล่วงหน้า
  useEffect(() => {
    [index - 1, index + 1].forEach((i) => {
      const f = images[(i + images.length) % images.length];
      if (f) new Image().src = thumbUrl(f, 1800);
    });
  }, [index, images]);

  if (!file) return null;

  const onTouchStart = (e) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e) => {
    const dx = e.changedTouches[0].clientX - touch.current.x;
    const dy = e.changedTouches[0].clientY - touch.current.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      dx > 0 ? prev() : next();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black text-white"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="flex items-center justify-between px-4 py-3 text-sm text-white/80">
        <span>
          {index + 1} / {images.length}
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onDownload(file)}
            disabled={busyId === file.id}
            className="rounded-full bg-gold-500 px-4 py-2 text-xs font-medium text-ongold disabled:opacity-60"
          >
            {busyId === file.id ? t('lb.loading') : t('lb.download')}
          </button>
          <button
            onClick={onClose}
            aria-label={t('common.close')}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-lg"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden" onClick={onClose}>
        <img
          key={file.id}
          src={thumbUrl(file, 1800)}
          alt={file.name}
          className="max-h-full max-w-full object-contain"
          onClick={(e) => e.stopPropagation()}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = fallbackFileImage(file.id, 1800);
          }}
        />
        <button
          onClick={(e) => {
            e.stopPropagation();
            prev();
          }}
          aria-label={t('lb.prev')}
          className="absolute left-2 hidden h-11 w-11 items-center justify-center rounded-full bg-white/10 text-xl hover:bg-white/20 md:flex"
        >
          ‹
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            next();
          }}
          aria-label={t('lb.next')}
          className="absolute right-2 hidden h-11 w-11 items-center justify-center rounded-full bg-white/10 text-xl hover:bg-white/20 md:flex"
        >
          ›
        </button>
      </div>
    </div>
  );
}
