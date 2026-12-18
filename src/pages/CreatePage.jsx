import { useState } from 'react';
import StudioLogo from '../components/StudioLogo.jsx';
import InstallPrompt from '../components/InstallPrompt.jsx';
import QRImage, { useQrDataUrl, downloadDataUrl } from '../components/QRImage.jsx';
import { extractFolderId, extractFileId, hasApiKey } from '../utils/drive.js';
import { buildGalleryUrl, copyText, packStudio } from '../utils/share.js';
import studioConfig from '../config/studioConfig.js';
import {
  THEME_PRESETS,
  DEFAULT_THEME_ID,
  buildThemeVars,
  packTheme,
  themeStyle,
} from '../utils/theme.js';

const today = () => new Date().toISOString().slice(0, 10);
const PROFILE_KEY = 'studioProfile';
const THEME_KEY = 'galleryTheme';

function loadTheme() {
  const base = { mode: 'preset', presetId: DEFAULT_THEME_ID, bg: '#1a120d', accent: '#c9a96a' };
  try {
    const saved = JSON.parse(localStorage.getItem(THEME_KEY) || 'null');
    if (saved && typeof saved === 'object') return { ...base, ...saved };
  } catch (_) {
    /* ignore */
  }
  return base;
}

// ช่องกรอกข้อมูลสตูดิโอ [ชื่อฟิลด์, ป้ายกำกับ, ตัวอย่าง]
const STUDIO_FIELDS = [
  ['studioName', 'ชื่อสตูดิโอ', 'Meelux Studio'],
  ['tagline', 'คำโปรย', 'Wedding & Event Photography'],
  ['logoUrl', 'ลิงก์โลโก้ (ไม่บังคับ — ลิงก์รูปหรือลิงก์แชร์ไฟล์ Drive)', 'https://drive.google.com/file/d/.../view'],
  ['lineId', 'Line ID', '@meeluxstudio'],
  ['lineUrl', 'ลิงก์แอด Line (เว้นว่างได้ ระบบสร้างจาก Line ID ให้)', 'https://line.me/ti/p/~@meeluxstudio'],
  ['phone', 'เบอร์โทรศัพท์', '081-234-5678'],
  ['facebookName', 'ชื่อเพจ Facebook', 'Meelux Studio'],
  ['facebookUrl', 'ลิงก์เพจ Facebook', 'https://facebook.com/...'],
  ['instagramUrl', 'ลิงก์ Instagram (ไม่บังคับ)', 'https://instagram.com/...'],
];

function loadProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null');
    if (saved && typeof saved === 'object') return { ...studioConfig, ...saved };
  } catch (_) {
    /* ignore */
  }
  return { ...studioConfig };
}

export default function CreatePage() {
  const [studio, setStudio] = useState(loadProfile);
  const [theme, setTheme] = useState(loadTheme);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(today());
  const [folderLink, setFolderLink] = useState('');
  const [coverMode, setCoverMode] = useState('auto'); // 'auto' | 'custom'
  const [coverLink, setCoverLink] = useState('');
  const [error, setError] = useState('');
  const [resultUrl, setResultUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const qrPng = useQrDataUrl(resultUrl, 800);

  const onSubmit = (e) => {
    e.preventDefault();
    setError('');
    setCopied(false);

    const folderId = extractFolderId(folderLink);
    if (!title.trim()) return setError('กรุณากรอกชื่อบ่าวสาว / ชื่องาน');
    if (!folderId) return setError('ลิงก์โฟลเดอร์ Google Drive ไม่ถูกต้อง — ลองคัดลอกลิงก์จากปุ่ม "แชร์" ใหม่อีกครั้ง');

    const payload = { n: title.trim(), d: date, f: folderId, s: packStudio(studio) };
    const t = packTheme(theme);
    if (t) payload.t = t; // โทนสีที่เลือก (ธีมเริ่มต้นไม่ต้องฝัง)
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(studio)); // จำข้อมูลสตูดิโอไว้ใช้ครั้งต่อไป
      localStorage.setItem(THEME_KEY, JSON.stringify(theme)); // จำโทนสีที่เลือกไว้
    } catch (_) {
      /* ignore */
    }
    if (coverMode === 'custom') {
      const coverId = extractFileId(coverLink);
      if (!coverId) return setError('ลิงก์รูปปกไม่ถูกต้อง — ต้องเป็นลิงก์แชร์ "ไฟล์รูป" จาก Google Drive');
      payload.c = coverId;
    }
    setResultUrl(buildGalleryUrl(payload));
  };

  const onCopy = async () => {
    const ok = await copyText(resultUrl);
    setCopied(ok);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="min-h-screen px-4 py-10">
      <div className="mx-auto max-w-lg">
        <StudioLogo studio={studio} size="lg" />
        <InstallPrompt />
        <h1 className="mt-8 text-center font-serif text-2xl text-gold-300">สร้างหน้าแกลลอรี่ส่งลูกค้า</h1>
        <p className="mt-1 text-center text-sm text-ivory/50">วางลิงก์โฟลเดอร์หลักเพียงลิงก์เดียว ระบบสร้างแท็บหมวดหมู่ให้อัตโนมัติ</p>

        {!hasApiKey() && (
          <div className="mt-6 rounded-xl border border-red-400/40 bg-red-500/10 p-4 text-sm text-red-200">
            ⚠️ ยังไม่ได้ตั้งค่า Google API Key (ตัวแปร <code>VITE_GOOGLE_API_KEY</code>) — หน้าแกลลอรี่จะโหลดรูปไม่ได้
            ดูวิธีตั้งค่าในไฟล์ README.md
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-8 space-y-5 rounded-3xl border border-cocoa-600 bg-cocoa-800/60 p-5">
          <div>
            <label className="mb-1.5 block text-sm text-gold-300">ชื่อบ่าวสาว / ชื่องาน</label>
            <input
              className="input-dark"
              placeholder="เช่น งานแต่งคุณเอ & คุณบี"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm text-gold-300">วันที่ถ่ายภาพ</label>
            <input type="date" className="input-dark" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>

          <div>
            <label className="mb-1.5 block text-sm text-gold-300">ลิงก์โฟลเดอร์หลัก Google Drive</label>
            <input
              className="input-dark"
              inputMode="url"
              placeholder="https://drive.google.com/drive/folders/..."
              value={folderLink}
              onChange={(e) => setFolderLink(e.target.value)}
            />
            <p className="mt-1.5 text-xs text-ivory/40">
              ต้องตั้งแชร์เป็น "ทุกคนที่มีลิงก์ (ผู้ดู)" — โฟลเดอร์ย่อยข้างในจะกลายเป็นแท็บอัตโนมัติ
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm text-gold-300">รูปภาพส่วนหัว (Cover)</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                ['auto', 'ใช้รูปแรกในโฟลเดอร์'],
                ['custom', 'วางลิงก์รูปเอง'],
              ].map(([val, label]) => (
                <button
                  type="button"
                  key={val}
                  onClick={() => setCoverMode(val)}
                  className={`rounded-xl border px-3 py-3 text-sm transition ${
                    coverMode === val
                      ? 'border-gold-500 bg-gold-500/15 text-gold-300'
                      : 'border-cocoa-600 text-ivory/60'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {coverMode === 'custom' && (
              <input
                className="input-dark mt-3"
                inputMode="url"
                placeholder="https://drive.google.com/file/d/.../view"
                value={coverLink}
                onChange={(e) => setCoverLink(e.target.value)}
              />
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm text-gold-300">โทนสีหน้าแกลลอรี่</label>
            <div className="grid grid-cols-3 gap-2">
              {THEME_PRESETS.map((p) => {
                const active = theme.mode === 'preset' && theme.presetId === p.id;
                return (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => setTheme((t) => ({ ...t, mode: 'preset', presetId: p.id }))}
                    className={`rounded-xl border p-2 text-center text-xs transition ${
                      active ? 'border-gold-500 bg-gold-500/15 text-gold-300' : 'border-cocoa-600 text-ivory/60'
                    }`}
                  >
                    <span
                      className="mx-auto mb-1.5 flex h-9 w-9 items-center justify-center rounded-full border border-white/20"
                      style={{ background: p.bg }}
                    >
                      <span className="h-3.5 w-3.5 rounded-full" style={{ background: p.accent }} />
                    </span>
                    {p.name}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setTheme((t) => ({ ...t, mode: 'custom' }))}
              className={`mt-2 w-full rounded-xl border px-3 py-2.5 text-sm transition ${
                theme.mode === 'custom' ? 'border-gold-500 bg-gold-500/15 text-gold-300' : 'border-cocoa-600 text-ivory/60'
              }`}
            >
              🎨 กำหนดสีเอง
            </button>

            {theme.mode === 'custom' && (
              <div className="mt-3 grid grid-cols-2 gap-3">
                {[
                  ['bg', 'สีพื้นหลัง'],
                  ['accent', 'สีเน้น (ปุ่ม/เส้น/ตัวอักษรเด่น)'],
                ].map(([key, label]) => (
                  <label key={key} className="block text-xs text-ivory/60">
                    {label}
                    <input
                      type="color"
                      value={theme[key]}
                      onChange={(e) => setTheme((t) => ({ ...t, [key]: e.target.value }))}
                      className="mt-1 block h-11 w-full cursor-pointer rounded-lg border border-cocoa-600 bg-transparent"
                    />
                  </label>
                ))}
              </div>
            )}

            {/* ตัวอย่างสีย่อส่วน */}
            {(() => {
              const sel =
                theme.mode === 'custom'
                  ? { bg: theme.bg, accent: theme.accent }
                  : THEME_PRESETS.find((p) => p.id === theme.presetId) || THEME_PRESETS[0];
              return (
                <div
                  style={themeStyle(buildThemeVars(sel.bg, sel.accent))}
                  className="mt-3 rounded-2xl border border-white/10 bg-cocoa-900 p-4 text-center text-ivory"
                >
                  <p className="font-serif text-xs uppercase tracking-[0.3em] text-gold-400">{studio.studioName || 'Studio'}</p>
                  <p className="mt-1 font-serif text-lg text-ivory">{title.trim() || 'ชื่องาน'}</p>
                  <div className="mx-auto mt-2 flex max-w-[220px] gap-2">
                    <span className="flex-1 rounded-full bg-gold-500 py-1.5 text-xs font-medium text-ongold">ดูรูปภาพ</span>
                    <span className="flex-1 rounded-full border border-gold-500/60 py-1.5 text-xs text-gold-300">ดาวน์โหลด</span>
                  </div>
                </div>
              );
            })()}
          </div>

          <details className="rounded-xl border border-cocoa-600 bg-cocoa-900/40 p-4">
            <summary className="cursor-pointer text-sm text-gold-300">
              ข้อมูลสตูดิโอของคุณ (แสดงบนหน้าแกลลอรี่) — กรอกครั้งเดียว ระบบจำไว้ให้
            </summary>
            <div className="mt-4 space-y-3">
              {STUDIO_FIELDS.map(([key, label, ph]) => (
                <div key={key}>
                  <label className="mb-1 block text-xs text-ivory/60">{label}</label>
                  <input
                    className="input-dark py-2.5 text-sm"
                    placeholder={ph}
                    value={studio[key] || ''}
                    onChange={(e) => setStudio((s) => ({ ...s, [key]: e.target.value }))}
                  />
                </div>
              ))}
              <p className="text-xs text-ivory/40">
                ข้อมูลนี้จะถูกฝังในลิงก์ของงานนี้ — ช่างภาพแต่ละคนจึงมีชื่อและช่องทางติดต่อเป็นของตัวเอง
              </p>
            </div>
          </details>

          {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

          <button type="submit" className="btn-gold w-full py-4 text-base">
            ✨ สร้างหน้าแกลลอรี่
          </button>
        </form>

        {resultUrl && (
          <div className="mt-8 rounded-3xl border border-gold-500/40 bg-cocoa-800 p-5 text-center">
            <p className="font-serif text-xl text-gold-300">สร้างเรียบร้อยแล้ว 🎉</p>

            <div className="mt-4 max-h-24 overflow-y-auto break-all rounded-xl bg-cocoa-900 p-3 text-left text-xs text-ivory/60">
              {resultUrl}
            </div>

            <p className="mt-3 text-xs text-ivory/50">
              ลูกค้าแค่กดลิงก์นี้ก็ดูรูปได้ทันที ไม่ต้องสแกนหรือติดตั้งอะไร
            </p>

            <div className="mt-4 space-y-3">
              <a
                href={`https://line.me/R/share?text=${encodeURIComponent(`ภาพ${title.trim() ? ' ' + title.trim() : ''} กดดูได้ที่นี่ 👉 ${resultUrl}`)}`}
                target="_blank"
                rel="noreferrer"
                className="btn-gold w-full"
              >
                💬 ส่งลิงก์ให้ลูกค้าทาง Line
              </a>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={onCopy} className="btn-outline">
                  {copied ? '✓ ก๊อปแล้ว' : 'ก๊อปปี้ลิงก์'}
                </button>
                <a href={resultUrl} target="_blank" rel="noreferrer" className="btn-outline">
                  เปิดดูตัวอย่าง
                </a>
              </div>
            </div>

            <details className="mt-5 rounded-xl border border-cocoa-600 p-3 text-center">
              <summary className="cursor-pointer text-sm text-ivory/60">แสดง QR Code (ไว้ให้แขกในงานสแกน)</summary>
              <div className="mt-4 flex flex-col items-center">
                <QRImage value={resultUrl} size={200} />
                <button
                  className="btn-outline mt-4"
                  onClick={() => qrPng && downloadDataUrl(qrPng, 'gallery-qr.png')}
                >
                  ⬇ ดาวน์โหลด QR Code (PNG)
                </button>
              </div>
            </details>
          </div>
        )}
      </div>
    </div>
  );
}
