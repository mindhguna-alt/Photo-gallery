import { thumbUrl, fallbackFileImage } from '../utils/drive.js';
import { useI18n } from '../i18n/index.jsx';

function aspect(file) {
  const m = file.imageMediaMetadata;
  if (!m || !m.width || !m.height) return undefined;
  const rotated = m.rotation === 1 || m.rotation === 3;
  return rotated ? `${m.height} / ${m.width}` : `${m.width} / ${m.height}`;
}

/**
 * ตารางรูปแบบ Masonry
 * - โหมดปกติ: แตะรูปเพื่อดูภาพใหญ่ / มีปุ่มดาวน์โหลดที่มุมรูปแต่ละใบ
 * - โหมดเลือกรูป: แตะรูปเพื่อเลือก/ยกเลิก (มีเครื่องหมายถูก)
 */
export default function MasonryGrid({ images, onOpen, selectMode, selectedIds, onToggle, onDownloadOne, busyId }) {
  const { t } = useI18n();
  return (
    <div className="columns-2 gap-2 md:columns-3 md:gap-3 lg:columns-4">
      {images.map((file, i) => {
        const selected = selectMode && selectedIds.has(file.id);
        return (
          <div
            key={file.id}
            className="relative mb-2 break-inside-avoid overflow-hidden rounded-md bg-cocoa-800 md:mb-3"
            style={{ aspectRatio: aspect(file) }}
          >
            <button
              className="block h-full w-full"
              onClick={() => (selectMode ? onToggle(file) : onOpen(i))}
              aria-label={selectMode ? t('grid.select', { name: file.name }) : t('grid.view', { name: file.name })}
            >
              <img
                src={thumbUrl(file, 600)}
                alt={file.name}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition duration-500 hover:scale-[1.03]"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = fallbackFileImage(file.id, 600);
                }}
              />
            </button>

            {selectMode ? (
              <>
                {selected && <span className="pointer-events-none absolute inset-0 bg-gold-500/20 ring-4 ring-inset ring-gold-500" />}
                <span
                  className={`pointer-events-none absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs font-bold ${
                    selected ? 'border-gold-500 bg-gold-500 text-ongold' : 'border-white/80 bg-black/30 text-transparent'
                  }`}
                >
                  ✓
                </span>
              </>
            ) : (
              <button
                aria-label={t('grid.download', { name: file.name })}
                onClick={(e) => {
                  e.stopPropagation();
                  onDownloadOne(file);
                }}
                disabled={busyId === file.id}
                className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-base text-white backdrop-blur-sm transition active:scale-90"
              >
                {busyId === file.id ? <span className="animate-pulse text-xs">…</span> : '⬇'}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
