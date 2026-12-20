import { useEffect, useMemo, useRef, useState } from 'react';
import { thumbUrl, fallbackFileImage } from '../utils/drive.js';
import { useI18n } from '../i18n/index.jsx';

const ratio = (file) => {
  const m = file.imageMediaMetadata;
  if (!m || !m.width || !m.height) return 1.5; // ไม่มีข้อมูลขนาด สมมติเป็นรูปแนวนอน
  return m.rotation === 1 || m.rotation === 3 ? m.height / m.width : m.width / m.height;
};

/** จัดแถวแบบ Justified: ทุกแถวกว้างเต็มพอดี ความสูงเท่ากันในแถว เรียงซ้าย→ขวา บน→ล่าง ตามลำดับชื่อไฟล์ */
function buildRows(images, width, target, gap) {
  const rows = [];
  let cur = [];
  let sum = 0;
  const flush = (last) => {
    if (!cur.length) return;
    const avail = width - gap * (cur.length - 1);
    let h = avail / sum;
    // แถวสุดท้ายที่ไม่เต็ม ไม่ยืดให้ใหญ่เกินไป
    if (last && h > target * 1.25) h = target;
    rows.push({ h, items: cur.map((c) => ({ ...c, w: c.r * h })) });
    cur = [];
    sum = 0;
  };
  images.forEach((file, i) => {
    const r = ratio(file);
    cur.push({ file, i, r });
    sum += r;
    if (sum * target + gap * (cur.length - 1) >= width) flush(false);
  });
  flush(true);
  return rows;
}

/**
 * ตารางรูปแบบ Justified rows (แถวพอดีกรอบ เรียงตามชื่อไฟล์)
 * - โหมดปกติ: แตะรูปเพื่อดูภาพใหญ่ / มีปุ่มดาวน์โหลดที่มุมรูปแต่ละใบ
 * - โหมดเลือกรูป: แตะรูปเพื่อเลือก/ยกเลิก (มีเครื่องหมายถูก)
 */
export default function MasonryGrid({ images, onOpen, selectMode, selectedIds, onToggle, onDownloadOne, busyId }) {
  const { t } = useI18n();
  const wrapRef = useRef(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const update = () => setWidth(Math.floor(el.clientWidth));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const gap = width >= 768 ? 12 : 8;
  const target = width >= 1000 ? 300 : width >= 768 ? 260 : width >= 520 ? 220 : 170;
  const rows = useMemo(() => (width ? buildRows(images, width, target, gap) : []), [images, width, target, gap]);

  return (
    <div ref={wrapRef} className="w-full" style={{ display: 'flex', flexDirection: 'column', gap }}>
      {rows.flatMap((row) => [
        <div key={row.items[0].file.id} className="flex" style={{ gap, height: row.h }}>
          {row.items.map(({ file, i, w }) => {
        const selected = selectMode && selectedIds.has(file.id);
        return (
          <div
            key={file.id}
            className="relative shrink-0 overflow-hidden rounded-md bg-cocoa-800"
            style={{ width: w, height: row.h }}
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
        </div>,
      ])}
    </div>
  );
}
