import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import StudioLogo from '../components/StudioLogo.jsx';
import MasonryGrid from '../components/MasonryGrid.jsx';
import Lightbox from '../components/Lightbox.jsx';
import QRModal from '../components/QRModal.jsx';
import Footer from '../components/Footer.jsx';
import Hero from '../components/Hero.jsx';
import studioConfig from '../config/studioConfig.js';
import { decodePayload, resolveStudio } from '../utils/share.js';
import { resolveTheme, applyThemeToDocument } from '../utils/theme.js';
import {
  listSubfolders,
  listImages,
  cleanFolderName,
  folderUrl,
  thumbUrl,
  fallbackFileImage,
} from '../utils/drive.js';

export default function GalleryPage() {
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
  const [error, setError] = useState('');
  const [lightbox, setLightbox] = useState(-1);
  const [showQr, setShowQr] = useState(false);
  const galleryRef = useRef(null);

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
    document.title = `${payload.n} | ${studio.studioName}`;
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
        if (!cancel) setError(e.message || 'เกิดข้อผิดพลาด');
      } finally {
        if (!cancel) setInitLoading(false);
      }
    })();
    return () => {
      cancel = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload]);

  const scrollToGallery = () => galleryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const onSelectTab = async (id) => {
    setActiveId(id);
    setLightbox(-1);
    scrollToGallery();
    try {
      await loadImages(id);
    } catch (e) {
      setError(e.message || 'โหลดรูปไม่สำเร็จ');
    }
  };

  if (!payload) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <StudioLogo />
        <p className="mt-8 text-ivory/70">ลิงก์แกลลอรี่ไม่ถูกต้องหรือไม่สมบูรณ์</p>
        <Link to="/" className="btn-outline mt-6">
          ไปหน้าสร้างแกลลอรี่
        </Link>
      </div>
    );
  }

  const images = cache[activeId] || [];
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
      <Hero studio={studio} payload={payload} coverSrc={coverSrc} coverFallback={coverFallback} onView={scrollToGallery} />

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
          <button
            onClick={() => setShowQr(true)}
            aria-label="แสดง QR Code"
            className="shrink-0 rounded-full border border-gold-500/50 px-4 py-2 text-sm text-gold-300"
          >
            ▦ QR
          </button>
        </div>
      </div>

      {/* ===== รูปภาพ ===== */}
      <main className="mx-auto max-w-6xl px-2 pt-4 md:px-4">
        {error && <p className="my-10 rounded-xl bg-red-500/10 p-4 text-center text-sm text-red-500">{error}</p>}

        {(initLoading || loadingId === activeId) && !images.length && !error && (
          <p className="py-20 text-center text-sm tracking-widest text-gold-300 animate-pulse">กำลังโหลดรูปภาพ…</p>
        )}

        {!initLoading && !error && loadingId !== activeId && images.length === 0 && (
          <p className="py-20 text-center text-sm text-ivory/50">ยังไม่มีรูปภาพในหมวดนี้</p>
        )}

        {images.length > 0 && (
          <>
            <p className="mb-3 px-1 text-xs text-ivory/40">{images.length} รูป</p>
            <MasonryGrid images={images} onOpen={setLightbox} />
          </>
        )}

        <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <a href={folderUrl(payload.f)} target="_blank" rel="noreferrer" className="btn-gold">
            📂 เปิด Google Drive ต้นฉบับ (ทั้งงาน)
          </a>
          {folders.length > 0 && activeId && (
            <a href={folderUrl(activeId)} target="_blank" rel="noreferrer" className="btn-outline">
              ⬇ ดาวน์โหลดหมวดนี้
            </a>
          )}
        </div>
      </main>

      <Footer studio={studio} />

      {lightbox >= 0 && (
        <Lightbox images={images} index={lightbox} onClose={() => setLightbox(-1)} onChange={setLightbox} />
      )}
      {showQr && <QRModal url={pageUrl} title={payload.n} onClose={() => setShowQr(false)} />}
    </div>
  );
}
