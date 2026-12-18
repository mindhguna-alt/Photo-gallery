import { useI18n } from '../i18n/index.jsx';

/** แถบเมนูลอยด้านล่างจอ: เลือกรูป / ดาวน์โหลด (ไม่ต้องเลื่อนไปท้ายอัลบั้ม) */
export default function FloatingBar({
  visible,
  selectMode,
  count,
  onStartSelect,
  onSelectAllCategory,
  onClear,
  onExit,
  onDownloadSelected,
  onDownloadAll,
}) {
  const { t } = useI18n();
  if (!visible && !selectMode) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="pointer-events-auto mx-auto max-w-md rounded-2xl border border-gold-500/40 bg-cocoa-900/95 p-3 shadow-2xl backdrop-blur-md">
        {selectMode ? (
          <>
            <div className="mb-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="text-ivory/80">
                {t('bar.selA')} <b className="text-base text-gold-300">{count}</b> {t('bar.selB')}
              </span>
              <div className="flex gap-3 text-gold-300">
                <button onClick={onSelectAllCategory}>{t('bar.selectAll')}</button>
                <button onClick={onClear}>{t('common.clear')}</button>
                <button onClick={onExit}>{t('common.cancel')}</button>
              </div>
            </div>
            <button className="btn-gold w-full disabled:opacity-40" disabled={!count} onClick={onDownloadSelected}>
              {count ? t('bar.downloadN', { n: count }) : t('bar.download')}
            </button>
          </>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-outline py-2.5" onClick={onStartSelect}>
              {t('bar.select')}
            </button>
            <button className="btn-gold py-2.5" onClick={onDownloadAll}>
              {t('bar.download')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
