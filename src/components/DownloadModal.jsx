import { useEffect, useMemo, useRef, useState } from 'react';
import { cleanFolderName, folderUrl } from '../utils/drive.js';
import {
  formatBytes,
  saveBlob,
  saveSequential,
  chunkFiles,
  prepareFiles,
  explainError,
  shouldUseShareSheet,
  isLineApp,
} from '../utils/download.js';
import { useI18n, errorText } from '../i18n/index.jsx';

/**
 * หน้าต่างดาวน์โหลด (เด้งจากด้านล่าง)
 * - preset = { files, title }  : ดาวน์โหลดรูปที่เลือกไว้
 * - ไม่มี preset              : ให้เลือกขอบเขต (ทั้งงาน / แยกหมวด) ก่อน
 * ดาวน์โหลดเป็นไฟล์รูปแยกไฟล์ ไม่ใช้ ZIP
 */
export default function DownloadModal({ payload, folders, getImages, preset, onClose }) {
  const { t, lang } = useI18n();
  const shareMode = useMemo(() => shouldUseShareSheet(), []);
  const [step, setStep] = useState(preset ? 'confirm' : 'scope'); // scope | loading | confirm
  const [files, setFiles] = useState(preset ? preset.files : []);
  const [title, setTitle] = useState(preset ? preset.title : '');
  const [error, setError] = useState(null);

  // สถานะการดาวน์โหลดแบบต่อเนื่อง (คอมพิวเตอร์/Android)
  const [run, setRun] = useState({ status: 'idle', done: 0, current: '', msg: '' });
  // สถานะแบบชุด (iPhone/iPad ผ่านเมนูแชร์)
  const [chunks, setChunks] = useState([]);
  const [started, setStarted] = useState(false);
  const abortRef = useRef(null);

  const totalBytes = useMemo(() => files.reduce((a, f) => a + (Number(f.size) || 0), 0), [files]);

  const scopes = useMemo(() => {
    if (!folders.length) return [{ id: '__all', label: t('dl.allPhotos'), ids: [payload.f], names: {} }];
    const names = {};
    folders.forEach((f) => {
      names[f.id] = cleanFolderName(f.name);
    });
    const list = folders.map((f) => ({ id: f.id, label: names[f.id], ids: [f.id], names }));
    if (folders.length > 1) list.unshift({ id: '__all', label: t('dl.allEvent'), ids: folders.map((f) => f.id), names });
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folders, payload.f, lang]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = () => {
    abortRef.current?.abort();
    onClose();
  };

  const pickScope = async (scope) => {
    setStep('loading');
    setError(null);
    try {
      const lists = await Promise.all(scope.ids.map((id) => getImages(id)));
      const multi = scope.ids.length > 1;
      const all = lists.flatMap((list, i) => list.map((f) => ({ ...f, dir: multi ? scope.names[scope.ids[i]] : '' })));
      setFiles(all);
      setTitle(scope.label);
      setStep('confirm');
    } catch (e) {
      setError(e);
      setStep('scope');
    }
  };

  /* ---------- คอมพิวเตอร์ / Android: ดาวน์โหลดต่อเนื่องทีละไฟล์ ---------- */
  const startSequential = async () => {
    const ac = new AbortController();
    abortRef.current = ac;
    setRun({ status: 'running', done: 0, current: '', msg: '' });
    let done = 0;
    try {
      await saveSequential(files, {
        signal: ac.signal,
        onProgress: (d, name) => {
          done = d;
          setRun({ status: 'running', done: d, current: name, msg: '' });
        },
      });
      setRun({ status: 'done', done: files.length, current: '', msg: '' });
    } catch (e) {
      setRun({
        status: e.name === 'AbortError' ? 'idle' : 'error',
        done,
        current: '',
        msg: e.name === 'AbortError' ? t('dl.stopped', { done }) : explainError(e),
      });
    }
  };

  const cancelRun = () => abortRef.current?.abort();

  /* ---------- iPhone / iPad: เตรียมเป็นชุด แล้วกดบันทึกผ่านเมนูแชร์ ---------- */
  const startShare = () => {
    abortRef.current = new AbortController();
    setChunks(chunkFiles(files).map((list) => ({ files: list, status: 'wait', objs: null, err: '' })));
    setStarted(true);
  };

  useEffect(() => {
    if (!shareMode || !started) return;
    if (chunks.some((c) => c.status === 'prep')) return;
    if (chunks.filter((c) => c.status === 'ready').length >= 2) return;
    const i = chunks.findIndex((c) => c.status === 'wait');
    if (i < 0) return;
    setChunks((prev) => prev.map((c, k) => (k === i ? { ...c, status: 'prep' } : c)));
    prepareFiles(chunks[i].files, abortRef.current?.signal)
      .then((objs) => setChunks((prev) => prev.map((c, k) => (k === i ? { ...c, status: 'ready', objs } : c))))
      .catch((e) =>
        setChunks((prev) => prev.map((c, k) => (k === i ? { ...c, status: 'error', err: explainError(e) } : c)))
      );
  }, [chunks, started, shareMode]);

  const saveChunk = async (i) => {
    const c = chunks[i];
    if (!c?.objs) return;
    const markSaved = () => setChunks((prev) => prev.map((x, k) => (k === i ? { ...x, status: 'saved', objs: null } : x)));
    try {
      await navigator.share({ files: c.objs });
      markSaved();
    } catch (e) {
      if (e.name === 'AbortError') return; // ปิดเมนูแชร์เอง ยังกดบันทึกใหม่ได้
      c.objs.forEach((f) => saveBlob(f, f.name)); // แชร์ไม่ได้ ใช้ดาวน์โหลดปกติแทน
      markSaved();
    }
  };

  const retryChunk = (i) => setChunks((prev) => prev.map((c, k) => (k === i ? { ...c, status: 'wait', err: '' } : c)));

  const allSaved = chunks.length > 0 && chunks.every((c) => c.status === 'saved');
  const pct = files.length ? Math.round((run.done / files.length) * 100) : 0;

  return (
    <div className="fixed inset-0 z-[55] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onClick={close}>
      <div
        className="max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-gold-500/30 bg-cocoa-800 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-ivory sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-xl text-gold-300">{t('dl.title')}</h3>
          <button onClick={close} aria-label={t('common.close')} className="flex h-9 w-9 items-center justify-center rounded-full bg-cocoa-700 text-lg">
            ✕
          </button>
        </div>

        {isLineApp() && (
          <p className="mt-3 rounded-xl border border-gold-500/40 bg-gold-500/10 p-3 text-xs leading-relaxed text-gold-300">
            {t('dl.lineWarn')}
          </p>
        )}

        {/* ขั้นเลือกขอบเขต */}
        {(step === 'scope' || step === 'loading') && (
          <div className="mt-4 space-y-2">
            <p className="text-sm text-ivory/60">{t('dl.pickScope')}</p>
            {scopes.map((s) => (
              <button
                key={s.id}
                disabled={step === 'loading'}
                onClick={() => pickScope(s)}
                className={`w-full rounded-xl border px-4 py-3 text-left text-sm transition disabled:opacity-50 ${
                  s.id === '__all' && folders.length > 1
                    ? 'border-gold-500 bg-gold-500/15 text-gold-300'
                    : 'border-cocoa-600 text-ivory/90 hover:border-gold-500/60'
                }`}
              >
                {s.label}
              </button>
            ))}
            {step === 'loading' && <p className="animate-pulse py-2 text-center text-sm text-gold-300">{t('dl.counting')}</p>}
            {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-500">{errorText(error, 'dl.errList')}</p>}
          </div>
        )}

        {/* ขั้นยืนยัน + ดาวน์โหลด */}
        {step === 'confirm' && (
          <div className="mt-4">
            <div className="rounded-xl border border-cocoa-600 bg-cocoa-900/60 p-4 text-center">
              <p className="text-sm text-ivory/60">{title}</p>
              <p className="mt-1 font-serif text-3xl text-gold-300">{t('gallery.count', { n: files.length })}</p>
              {totalBytes > 0 && <p className="mt-1 text-xs text-ivory/50">{t('dl.size', { size: formatBytes(totalBytes) })}</p>}
            </div>

            {files.length === 0 && <p className="mt-4 text-center text-sm text-ivory/60">{t('dl.none')}</p>}

            {/* คอมพิวเตอร์ / Android */}
            {files.length > 0 && !shareMode && (
              <div className="mt-4">
                {run.status === 'idle' || run.status === 'error' ? (
                  <button className="btn-gold w-full py-3.5 text-base" onClick={startSequential}>
                    {run.done ? t('dl.again') : t('dl.start', { n: files.length })}
                  </button>
                ) : null}

                {run.status === 'running' && (
                  <div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-cocoa-700">
                      <div className="h-full rounded-full bg-gold-500 transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-2 text-center text-sm text-ivory/80">
                      {t('dl.progress', { done: run.done, total: files.length })}
                    </p>
                    <p className="truncate text-center text-xs text-ivory/40">{run.current}</p>
                    <button className="btn-outline mt-3 w-full" onClick={cancelRun}>
                      {t('dl.stop')}
                    </button>
                  </div>
                )}

                {run.status === 'done' && (
                  <p className="rounded-xl bg-gold-500/15 p-4 text-center text-sm text-gold-300">
                    {t('dl.done', { n: files.length })}
                  </p>
                )}
                {run.msg && <p className="mt-3 text-center text-sm text-ivory/70">{run.msg}</p>}
                <p className="mt-3 text-center text-[11px] leading-relaxed text-ivory/40">
                  {t('dl.multiHint')}
                </p>
              </div>
            )}

            {/* iPhone / iPad */}
            {files.length > 0 && shareMode && (
              <div className="mt-4">
                {!started ? (
                  <button className="btn-gold w-full py-3.5 text-base" onClick={startShare}>
                    {t('dl.prepare', { n: files.length })}
                  </button>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs leading-relaxed text-ivory/60">
                      {t('dl.iosHint')}
                    </p>
                    {chunks.map((c, i) => (
                      <div key={i} className="flex items-center justify-between rounded-xl border border-cocoa-600 px-4 py-2.5 text-sm">
                        <span>
                          {t('dl.chunk', { i: i + 1 })}{' '}
                          <span className="text-ivory/50">{t('dl.chunkCount', { n: c.files.length })}</span>
                        </span>
                        {c.status === 'wait' && <span className="text-ivory/40">{t('dl.wait')}</span>}
                        {c.status === 'prep' && <span className="animate-pulse text-gold-300">{t('dl.prep')}</span>}
                        {c.status === 'ready' && (
                          <button className="rounded-full bg-gold-500 px-4 py-1.5 text-xs font-medium text-ongold" onClick={() => saveChunk(i)}>
                            {t('dl.save')}
                          </button>
                        )}
                        {c.status === 'saved' && <span className="text-gold-300">{t('dl.saved')}</span>}
                        {c.status === 'error' && (
                          <button className="rounded-full border border-gold-500/60 px-3 py-1.5 text-xs text-gold-300" onClick={() => retryChunk(i)}>
                            {t('dl.retry')}
                          </button>
                        )}
                      </div>
                    ))}
                    {chunks.some((c) => c.status === 'error') && (
                      <p className="text-xs text-red-500">{chunks.find((c) => c.status === 'error')?.err}</p>
                    )}
                    {allSaved && <p className="rounded-xl bg-gold-500/15 p-3 text-center text-sm text-gold-300">{t('dl.allSaved')}</p>}
                  </div>
                )}
              </div>
            )}

            {!preset && step === 'confirm' && run.status !== 'running' && !started && (
              <button
                className="mt-3 w-full text-center text-xs text-ivory/50 underline"
                onClick={() => {
                  setStep('scope');
                  setRun({ status: 'idle', done: 0, current: '', msg: '' });
                }}
              >
                {t('dl.another')}
              </button>
            )}
          </div>
        )}

        <a
          href={folderUrl(payload.f)}
          target="_blank"
          rel="noreferrer"
          className="mt-5 block text-center text-xs text-ivory/40 underline"
        >
          {t('dl.fallback')}
        </a>
      </div>
    </div>
  );
}
