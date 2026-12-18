import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import StudioLogo from '../components/StudioLogo.jsx';
import MasonryGrid from '../components/MasonryGrid.jsx';
import Lightbox from '../components/Lightbox.jsx';
import QRModal from '../components/QRModal.jsx';
import Footer from '../components/Footer.jsx';
import Hero from '../components/Hero.jsx';
import FloatingBar from '../components/FloatingBar.jsx';
import DownloadModal from '../components/DownloadModal.jsx';
import LangSwitch from '../components/LangSwitch.jsx';
import { useI18n, errorText } from '../i18n/index.jsx';
import studioConfig from '../config/studioConfig.js';
import { decodePayload, resolveStudio } from '../utils/share.js';
import { resolveTheme, applyThemeToDocument } from '../utils/theme.js';
import { downloadOne, explainError } from '../utils/download.js';
import {
  listSubfolders,
  listImages,
  cleanFolderName,
  folderUrl,
  thumbUrl,
  fallbackFileImage,
} from '../utils/drive.js';

export default function GalleryPage() {
  const { t, lang } = useI18n();
  const [params] = useSearchParams();
  const payload = useMemo(() => decodePayload(params.get('d')), [params]);
  const studio = useMemo(() => resolveStudio(payload, studioConfig), [payload]);
  const theme = useMemo(() => resolveTheme(payload?.t), [payload]);

  // ใช้โทนสีที่ช่างภาพเลือกกับทั้งหน้า (รวมพื้นหลัง)
  useLayoutEffect(() => applyThemeToDocument(theme), [theme]);

  const [folders, setFolders] = useState([]); // โฟลเดอร์ย่อย
  const [activeId, setActiveId] = useState('');
  const [cache, setCache] = useState({}); // แคชรูปที่โหลดแล้ว { folderId: [files] }
  const cacheRef = useRef({});
  const [loadingId, setLoadingId] = useState('');
  const [initLoading, setInitLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lightbox, setLightbox] = useState(-1);
  const [showQr, setShowQr] = useState(false);
  const galleryRef = useRef(null);

  // ดาวน์โหลด / เลือกรูป
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState({}); // { fileId: file }
  const [downloadReq, setDownloadReq] = useState(null); // null | { preset?: {files,title} }
  const [busyId, setBusyId] = useState('');
  const [toast, setToast] = useState('');
  const [pastHero, setPastHero] = useState(false);

  useEffect(() => {
    const onScroll = () => setPastHero(window.scrollY > window.innerHeight * 0.5);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const pageUrl = typeof window !== 'undefined' ? window.location.href : '';

  const loadImages = async (id) => {
    if (cacheRef.current[id]) return; // มีแคชแล้ว ไม่โหลดซ้ำ
    setLoadingId(id);
    try {
      const files = await listImages(id);
      cacheRef.current[id] = files;
      setCache({ ...cacheRef.current });
    } finally {
      setLoadingId((cur) => (cur === id ? '' : cur));
    }
  };

  useEffect(() => {
    if (!payload) {
      setInitLoading(false);
      return undefined;
    }
    let cancel = false;
    (async () => {
      try {
        const subs = await listSubfolders(payload.f);
        if (cancel) return;
        setFolders(subs);
        const firstId = subs.length ? subs[0].id : payload.f;
        setActiveId(firstId);
        await loadImages(firstId);
      } catch (e) {
        if (!cancel) setError(e);
      } finally {
        if (!cancel) setInitLoading(false);
      }
    })();
    return () => {
      cancel = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload]);

  useEffect(() => {
    if (payload) document.title = `${payload.n} | ${studio.studioName}`;
  }, [payload, studio, lang]);

  const getImages = async (id) => {
    await loadImages(id);
    return cacheRef.current[id] || [];
  };

  const handleDownloadOne = async (file) => {
    if (busyId) return;
    setBusyId(file.id);
    try {
      await downloadOne(file);
    } catch (e) {
      setToast(explainError(e));
    } finally {
      setBusyId('');
    }
  };

  const toggleSelect = (file) =>
    setSelected((prev) => {
      const next = { ...prev };
      if (next[file.id]) delete next[file.id];
      else next[file.id] = { ...file, dir: '' };
      return next;
    });

  const selectAllInCategory = () =>
    setSelected((prev) => {
      const next = { ...prev };
      (cacheRef.current[activeId] || []).forEach((f) => {
        next[f.id] = { ...f, dir: '' };
      });
      return next;
    });

  const exitSelect = () => {
    setSelectMode(false);
    setSelected({});
  };

  const scrollToGallery = () => galleryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const onSelectTab = async (id) => {
    setActiveId(id);
    setLightbox(-1);
    scrollToGallery();
    try {
      await loadImages(id);
    } catch (e) {
      setError(e);
    }
  };

  if (!payload) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <StudioLogo />
        <p className="mt-8 text-ivory/70">{t('gallery.invalid')}</p>
        <Link to="/" className="btn-outline mt-6">
          {t('gallery.toCreate')}
        </Link>
      </div>
    );
  }

  const images = cache[activeId] || [];
  const selectedIds = new Set(Object.keys(selected));
  const selectedCount = selectedIds.size;
  const firstFolderId = folders.length ? folders[0].id : payload.f;
  const firstImage = (cache[firstFolderId] || [])[0];
  const coverSrc = payload.c
    ? `https://lh3.googleusercontent.com/d/${payload.c}=w2000`
    : firstImage
    ? thumbUrl(firstImage, 2000)
    : '';
  const coverFallback = payload.c
    ? fallbackFileImage(payload.c, 2000)
    : firstImage
    ? fallbackFileImage(firstImage.id, 2000)
    : '';

  return (
    <div className="min-h-screen bg-cocoa-900 text-ivory">
      {/* ===== หน้าปก: รูปปก + ชื่อสตู + ชื่องาน + วันที่ + ช่องทางติดต่อ ===== */}
      <Hero studio={studio} payload={payload} coverSrc={coverSrc} coverFallback={coverFallback} onView={scrollToGallery} onDownload={() => setDownloadReq({})} />

      {/* ===== แท็บหมวดหมู่ + ปุ่ม QR ===== */}
      <div ref={galleryRef} />
      <div className="sticky top-0 z-30 border-b border-gold-500/20 bg-cocoa-900/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-3">
          <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto">
            {folders.length > 0 ? (
              folders.map((f) => (
                <button
                  key={f.id}
                  onClick={() => onSelectTab(f.id)}
                  className={`shrink-0 whitespace-nowrap rounded-full px-5 py-2 text-sm transition ${
                    activeId === f.id
                      ? 'bg-gold-500 font-medium text-ongold'
                      : 'border border-cocoa-600 text-ivory/70 hover:border-gold-500/60'
                  }`}
                >
                  {cleanFolderName(f.name)}
                </button>
              ))
            ) : (
              <span className="px-2 py-2 text-sm tracking-widest text-gold-300">ALL PHOTOS</span>
            )}
          </div>
          <LangSwitch compact />
          <button
            onClick={() => setShowQr(true)}
            aria-label={t('gallery.qrAria')}
            className="shrink-0 rounded-full border border-gold-500/50 px-4 py-2 text-sm text-gold-300"
          >
            ▦ QR
          </button>
        </div>
      </div>

      {/* ===== รูปภาพ ===== */}
      <main className="mx-auto max-w-6xl px-2 pb-24 pt-4 md:px-4">
        {error && <p className="my-10 rounded-xl bg-red-500/10 p-4 text-center text-sm text-red-500">{errorText(error, 'gallery.errLoad')}</p>}

        {(initLoading || loadingId === activeId) && !images.length && !error && (
          <p className="py-20 text-center text-sm tracking-widest text-gold-300 animate-pulse">{t('gallery.loading')}</p>
        )}

        {!initLoading && !error && loadingId !== activeId && images.length === 0 && (
          <p className="py-20 text-center text-sm text-ivory/50">{t('gallery.empty')}</p>
        )}

        {images.length > 0 && (
          <>
            <p className="mb-3 px-1 text-xs text-ivory/40">
              {t('gallery.count', { n: images.length })}{selectMode ? t('gallery.tapSelect') : ''}
            </p>
            <MasonryGrid
              images={images}
              onOpen={setLightbox}
              selectMode={selectMode}
              selectedIds={selectedIds}
              onToggle={toggleSelect}
              onDownloadOne={handleDownloadOne}
              busyId={busyId}
            />
          </>
        )}

        <div className="mt-10 text-center">
          <a href={folderUrl(payload.f)} target="_blank" rel="noreferrer" className="btn-outline">
            {t('gallery.openDrive')}
          </a>
        </div>
      </main>

      <Footer studio={studio} />

      {lightbox >= 0 && (
        <Lightbox
          images={images}
          index={lightbox}
          onClose={() => setLightbox(-1)}
          onChange={setLightbox}
          onDownload={handleDownloadOne}
          busyId={busyId}
        />
      )}

      <FloatingBar
        visible={pastHero && images.length > 0}
        selectMode={selectMode}
        count={selectedCount}
        onStartSelect={() => setSelectMode(true)}
        onSelectAllCategory={selectAllInCategory}
        onClear={() => setSelected({})}
        onExit={exitSelect}
        onDownloadSelected={() =>
          setDownloadReq({ preset: { files: Object.values(selected), title: t('dl.selected') } })
        }
        onDownloadAll={() => setDownloadReq({})}
      />

      {toast && (
        <div className="fixed inset-x-4 bottom-28 z-[60] mx-auto max-w-md rounded-xl border border-red-400/50 bg-cocoa-900/95 px-4 py-3 text-center text-sm text-ivory shadow-xl">
          {toast}
        </div>
      )}

      {downloadReq && (
        <DownloadModal
          payload={payload}
          folders={folders}
          getImages={getImages}
          preset={downloadReq.preset}
          onClose={() => setDownloadReq(null)}
        />
      )}
      {showQr && <QRModal url={pageUrl} title={payload.n} onClose={() => setShowQr(false)} />}
    </div>
  );
}
