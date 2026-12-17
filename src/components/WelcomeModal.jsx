import { useEffect, useState } from 'react';
import StudioLogo from './StudioLogo.jsx';
import { cleanFolderName, folderUrl } from '../utils/drive.js';
import { formatThaiDate } from '../utils/share.js';

/** ป็อปอัพต้อนรับ: แสดงข้อมูลสตูดิโอก่อน แล้วมีปุ่มดูภาพ / เปิด Google Drive / ดาวน์โหลดภาพ */
export default function WelcomeModal({ studio, payload, folders, onView }) {
  const [showDownload, setShowDownload] = useState(false);
  const telHref = studio.phone ? `tel:${studio.phone.replace(/[^0-9+]/g, '')}` : '';

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const chip =
    'inline-flex items-center gap-1.5 rounded-full border border-gold-500/40 px-3 py-1.5 text-xs text-gold-300 transition hover:bg-gold-500/10';

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-md">
      <div className="my-auto w-full max-w-sm rounded-3xl border border-gold-500/30 bg-gradient-to-b from-cocoa-800 to-cocoa-950 p-6 text-center shadow-2xl">
        {/* ข้อมูลสตูดิโอ */}
        <p className="text-[10px] uppercase tracking-[0.4em] text-gold-500">Photographed by</p>
        <div className="mt-3">
          <StudioLogo studio={studio} size="lg" />
        </div>

        {(studio.lineUrl || studio.facebookUrl || studio.instagramUrl || telHref) && (
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {studio.lineUrl && (
              <a href={studio.lineUrl} target="_blank" rel="noreferrer" className={chip}>
                💬 Line
              </a>
            )}
            {studio.facebookUrl && (
              <a href={studio.facebookUrl} target="_blank" rel="noreferrer" className={chip}>
                📘 Facebook
              </a>
            )}
            {studio.instagramUrl && (
              <a href={studio.instagramUrl} target="_blank" rel="noreferrer" className={chip}>
                📷 Instagram
              </a>
            )}
            {telHref && (
              <a href={telHref} className={chip}>
                📞 โทร
              </a>
            )}
          </div>
        )}

        <div className="mx-auto my-5 h-px w-14 bg-gold-500/50" />

        {/* ชื่องาน */}
        <h2 className="font-serif text-2xl leading-snug text-ivory">{payload.n}</h2>
        {payload.d && <p className="mt-1 text-sm tracking-widest text-gold-300">{formatThaiDate(payload.d)}</p>}

        {/* ปุ่มต่างๆ */}
        <div className="mt-6 space-y-3">
          <button className="btn-gold w-full py-3.5 text-base" onClick={onView}>
            🖼 ดูภาพ
          </button>

          <a href={folderUrl(payload.f)} target="_blank" rel="noreferrer" className="btn-outline w-full">
            📂 เปิดใน Google Drive
          </a>

          <button className="btn-outline w-full" onClick={() => setShowDownload((v) => !v)}>
            ⬇ ดาวน์โหลดภาพ {showDownload ? '▴' : '▾'}
          </button>

          {showDownload && (
            <div className="space-y-2 rounded-2xl border border-cocoa-600 bg-cocoa-900/60 p-3 text-left">
              <a
                href={folderUrl(payload.f)}
                target="_blank"
                rel="noreferrer"
                className="block rounded-xl bg-gold-500/15 px-4 py-3 text-sm text-gold-300 hover:bg-gold-500/25"
              >
                ทั้งงาน (ทุกหมวด)
              </a>
              {folders.map((f) => (
                <a
                  key={f.id}
                  href={folderUrl(f.id)}
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-xl border border-cocoa-600 px-4 py-2.5 text-sm text-ivory/80 hover:border-gold-500/50"
                >
                  {cleanFolderName(f.name)}
                </a>
              ))}
              <p className="px-1 pt-1 text-[11px] leading-relaxed text-ivory/40">
                ในหน้า Google Drive กดเลือกรูปทั้งหมด แล้วกดจุดสามจุด (⋮) → ดาวน์โหลด ระบบจะรวมเป็นไฟล์ ZIP ให้
                หรือกดดาวน์โหลดทีละรูปได้ตอนดูภาพขยาย
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
