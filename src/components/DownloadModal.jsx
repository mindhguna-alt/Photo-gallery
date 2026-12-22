import { useEffect, useMemo, useRef, useState } from 'react';
import { cleanFolderName, folderUrl } from '../utils/drive.js';
import {
  formatBytes,
  saveSequential,
  chunkFiles,
  explainError,
  isIos,
  isLineApp,
} from '../utils/download.js';
import { useI18n, errorText } from '../i18n/index.jsx';

export default function DownloadModal({ payload, folders, getImages, preset, onClose }) {
  const { t, lang } = useI18n();
  const iosDevice = useMemo(() => isIos(), []);
  const [step, setStep] = useState(preset ? 'confirm' : 'scope'); // scope | loading | confirm
  const [files, setFiles] = useState(preset ? preset.files : []);
  const [title, setTitle] = useState(preset ? preset.title : '');
  const [error, setError] = useState(null);

  // สถานะการดาวน์โหลดแบบต่อเนื่อง (คอมพิวเตอร์ / Android)
  const [run, setRun] = useState({ status: 'idle', done: 0, current: '', msg: '' });

  // สถานะการดาวน์โหลดแบบแบ่งชุดละ 10 รูป (iPhone / iPad)
  const [chunks, setChunks] = useState([]);
  const [activeChunkIdx, setActiveChunkIdx] = useState(-1);
  const [chunkProgress, setChunkProgress] = useState({ done: 0, total: 0 });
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
    if (iosDevice && files.length > 0) {
      setChunks(chunkFiles(files, 10).map((list) => ({ files: list, status: 'idle', skipped: 0 })));
      setActiveChunkIdx(-1);
    }
  }, [iosDevice, files]);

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

  /* ---------- คอมพิวเตอร์ / Android: โหลดเรียงทีละรูป ---------- */
  const startSequential = async () => {
    const ac = new AbortController();
    abortRef.current = ac;
    setRun({ status: 'running', done: 0, current: '', msg: '' });
    let done = 0;
    try {
      const res = await saveSequential(files, {
        signal: ac.signal,
        onProgress: (d, _tot, name) => {
          done = d;
          setRun({ status: 'running', done: d, current: name, msg: '' });
        },
      });
      setRun({
        status: 'done',
        done: files.length,
        current: '',
        msg: res.skipped > 0 ? `(ข้ามรูปที่โหลดไม่สำเร็จ ${res.skipped} รูป)` : '',
      });
    } catch (e) {
      setRun({
        status: e.name === 'AbortError' ? 'idle' : 'error',
        done,
        current: '',
        msg: e.name === 'AbortError' ? t('dl.stopped', { done }) : explainError(e),
      });
    }
  };

  const cancelRun = () => {
    abortRef.current?.abort();
    setActiveChunkIdx(-1);
    setChunks((prev) => prev.map((c) => (c.status === 'running' ? { ...c, status: 'idle' } : c)));
  };

  /* ---------- iPhone / iPad: โหลดแบ่งชุดละ 10 รูป (Sequential + 700ms + ล้าง RAM ทันที) ---------- */
  const downloadChunkIos = async (idx) => {
    if (activeChunkIdx !== -1) return; // ป้องกันการกดซ้อนระหว่างโหลด
    const target = chunks[idx];
    if (!target) return;

    const ac = new AbortController();
    abortRef.current = ac;
    setActiveChunkIdx(idx);
    setChunkProgress({ done: 1, total: target.files.length });
    setChunks((prev) => prev.map((c, i) => (i === idx ? { ...c, status: 'running' } : c)));

    try {
      const res = await saveSequential(target.files, {
        signal: ac.signal,
        onProgress: (d, tot) => {
          setChunkProgress({ done: d, total: tot });
        },
      });
      setChunks((prev) =>
        prev.map((c, i) => (i === idx ? { ...c, status: 'done', skipped: res.skipped } : c))
      );
    } catch (e) {
      const isAbort = e.name === 'AbortError';
      setChunks((prev) =>
        prev.map((c, i) => (i === idx ? { ...c, status: isAbort ? 'idle' : 'error' } : c))
      );
      if (!isAbort) setError(e);
    } finally {
      setActiveChunkIdx(-1);
      abortRef.current = null;
    }
  };

  const allChunksDone = chunks.length > 0 && chunks.every((c) => c.status === 'done');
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
            {files.length > 0 && !iosDevice && (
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
                    <p className="mt-2 text-center text-sm font-medium text-gold-300">
                      กำลังโหลด {run.done}/{files.length}...
                    </p>
                    <p className="truncate text-center text-xs text-ivory/40">{run.current}</p>
                    <button className="btn-outline mt-3 w-full" onClick={cancelRun}>
                      ยกเลิกการดาวน์โหลด
                    </button>
                  </div>
                )}

                {run.status === 'done' && (
                  <p className="rounded-xl bg-gold-500/15 p-4 text-center text-sm text-gold-300">
                    {t('dl.done', { n: files.length })} {run.msg}
                  </p>
                )}
                {run.msg && run.status !== 'done' && <p className="mt-3 text-center text-sm text-ivory/70">{run.msg}</p>}
              </div>
            )}

            {/* iPhone / iPad: แบ่งชุดละ 10 รูป โหลดเรียงทีละรูปไม่ค้าง */}
            {files.length > 0 && iosDevice && (
              <div className="mt-4 space-y-2.5">
