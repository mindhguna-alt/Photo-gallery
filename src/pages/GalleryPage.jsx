import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import StudioLogo from '../components/StudioLogo.jsx';
import MasonryGrid from '../components/MasonryGrid.jsx';
import Lightbox from '../components/Lightbox.jsx';
import QRModal from '../components/QRModal.jsx';
import Footer from '../components/Footer.jsx';
import WelcomeModal from '../components/WelcomeModal.jsx';
import studioConfig from '../config/studioConfig.js';
import { decodePayload, formatThaiDate, resolveStudio } from '../utils/share.js';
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
  const welcomeKey = payload ? `welcomed:${payload.f}` : '';
  const [showWelcome, setShowWelcome] = useState(() => {
    try {
      return !sessionStorage.getItem(welcomeKey);
    } catch (_) {
      return true;
    }
  });

  // ปิดป็อปอัพต้อนรับ แล้วเลื่อนไปที่รูปภาพ
  const closeWelcome = () => {
    setShowWelcome(false);
    try {
      sessionStorage.setItem(welcomeKey, '1');
    } catch (_) {
      /* ignore */
    }
    setTimeout(() => galleryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };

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
    document.title = `${payload.n} | Photo Gallery`;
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

  const onSelectTab = async (id) => {
    setActiveId(id);
    setLightbox(-1);
    galleryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
    <div className="min-h-screen bg-cocoa-900">
      {/* ===== Hero Cover ===== */}
      <section className="relative flex h-[100svh] min-h-[520px] w-full items-end justify-center overflow-hidden bg-cocoa-950">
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
        <div className="absolute inset-0 bg-gradient-to-t from-cocoa-950 via-cocoa-950/50 to-black/20" />
        <div className="relative z-10 w-full px-6 pb-16 text-center">
          <StudioLogo studio={studio} size="lg" />
          <div className="mx-auto my-6 h-px w-14 bg-gold-500/60" />
          <h1 className="font-serif text-3xl font-medium leading-snug text-ivory md:text-5xl">{payload.n}</h1>
          {payload.d && <p className="mt-3 text-sm tracking-widest text-gold-300">{formatThaiDate(payload.d)}</p>}
          <button
            className="btn-gold mt-8"
            onClick={() => galleryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          >
            ดูรูปภาพ
          </button>
        </div>
      </section>

      {/* ===== Tabs + QR ===== */}
      <div ref={galleryRef} className="scroll-mt-0" />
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
                      ? 'bg-gold-500 font-medium text-cocoa-950'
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

      {/* ===== Photos ===== */}
      <main className="mx-auto max-w-6xl px-2 pt-4 md:px-4">
        {error && <p className="my-10 rounded-xl bg-red-500/10 p-4 text-center text-sm text-red-300">{error}</p>}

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

        <div className="mt-10 text-center">
          <a href={folderUrl(payload.f)} target="_blank" rel="noreferrer" className="btn-gold">
            ⬇ ดาวน์โหลดทั้งหมด (Google Drive)
          </a>
        </div>
      </main>

      <Footer pageUrl={pageUrl} studio={studio} />

      {lightbox >= 0 && (
        <Lightbox images={images} index={lightbox} onClose={() => setLightbox(-1)} onChange={setLightbox} />
      )}
      {showWelcome && <WelcomeModal studio={studio} payload={payload} folders={folders} onView={closeWelcome} />}
      {showQr && <QRModal url={pageUrl} title={payload.n} onClose={() => setShowQr(false)} />}
    </div>
  );
}
