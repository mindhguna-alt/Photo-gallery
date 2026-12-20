import { useState } from 'react';
import StudioLogo from '../components/StudioLogo.jsx';
import InstallPrompt from '../components/InstallPrompt.jsx';
import QRImage, { useQrDataUrl, downloadDataUrl } from '../components/QRImage.jsx';
import { extractFolderId, extractFileId, hasApiKey } from '../utils/drive.js';
import { buildGalleryUrl, copyText, packStudio } from '../utils/share.js';
import LangSwitch from '../components/LangSwitch.jsx';
import { useI18n } from '../i18n/index.jsx';
import { Link } from 'react-router-dom';
import { EVENT_TYPES, DEFAULT_EVENT_TYPE, addHistory, loadHistory } from '../utils/history.js';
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

// ช่องกรอกข้อมูลสตูดิโอ [ชื่อฟิลด์, ตัวอย่าง] — ป้ายกำกับอยู่ใน i18n (field.*)
const STUDIO_FIELDS = [
  ['studioName', 'Meelux Studio'],
  ['tagline', 'Wedding & Event Photography'],
  ['logoUrl', 'https://drive.google.com/file/d/.../view'],
  ['lineId', '@meeluxstudio'],
  ['lineUrl', 'https://line.me/ti/p/~@meeluxstudio'],
  ['phone', '081-234-5678'],
  ['facebookName', 'Meelux Studio'],
  ['facebookUrl', 'https://facebook.com/...'],
  ['instagramUrl', 'https://instagram.com/...'],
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
  const { t, lang } = useI18n();
  const [studio, setStudio] = useState(loadProfile);
  const [theme, setTheme] = useState(loadTheme);
  const [eventType, setEventType] = useState(() => {
    try {
      return localStorage.getItem('lastEventType') || DEFAULT_EVENT_TYPE;
    } catch (_) {
      return DEFAULT_EVENT_TYPE;
    }
  });
  const [customType, setCustomType] = useState('');
  const [historyCount, setHistoryCount] = useState(() => loadHistory().length);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(today());
  const [folderLink, setFolderLink] = useState('');
  const [coverMode, setCoverMode] = useState('auto'); // 'auto' | 'custom'
  const [coverLink, setCoverLink] = useState('');
  const [error, setError] = useState('');
  const [resultUrl, setResultUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [externalBrowser, setExternalBrowser] = useState(() => {
    try {
      return localStorage.getItem('externalBrowser') !== '0';
    } catch (_) {
      return true;
    }
  });

  const qrPng = useQrDataUrl(resultUrl, 800);

  const onSubmit = (e) => {
    e.preventDefault();
    setError('');
    setCopied(false);

    const folderId = extractFolderId(folderLink);
    if (!title.trim()) return setError(t('create.errTitle'));
    if (!folderId) return setError(t('create.errFolder'));

    const payload = { n: title.trim(), d: date, f: folderId, s: packStudio(studio) };
    const packed = packTheme(theme);
    if (packed) payload.t = packed; // โทนสีที่เลือก (ธีมเริ่มต้นไม่ต้องฝัง)
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(studio)); // จำข้อมูลสตูดิโอไว้ใช้ครั้งต่อไป
      localStorage.setItem(THEME_KEY, JSON.stringify(theme)); // จำโทนสีที่เลือกไว้
    } catch (_) {
      /* ignore */
    }
    if (coverMode === 'custom') {
      const coverId = extractFileId(coverLink);
      if (!coverId) return setError(t('create.errCover'));
      payload.c = coverId;
    }
    try {
      localStorage.setItem('externalBrowser', externalBrowser ? '1' : '0');
    } catch (_) {
      /* ignore */
    }
    const url = buildGalleryUrl(payload, { externalBrowser });
    setResultUrl(url);
    // เก็บเป็นประวัติ จัดหมวดตามประเภทงาน
    setHistoryCount(
      addHistory({
        folder: folderId,
        title: title.trim(),
        date,
        type: eventType,
        customType: eventType === 'other' ? customType.trim() : '',
        url,
      }).length,
    );
    try {
      localStorage.setItem('lastEventType', eventType);
    } catch (_) {
      /* ignore */
    }
  };

  const onCopy = async () => {
    const ok = await copyText(resultUrl);
    setCopied(ok);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="relative min-h-screen px-4 py-10">
      <LangSwitch className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] z-20" />
      <div className="mx-auto max-w-lg">
        <StudioLogo studio={studio} size="lg" />
        <InstallPrompt />
        <h1 className="mt-8 text-center font-serif text-2xl text-gold-300">{t('create.title')}</h1>
        <p className="mt-1 text-center text-sm text-ivory/50">{t('create.subtitle')}</p>

        {!hasApiKey() && (
          <div className="mt-6 rounded-xl border border-red-400/40 bg-red-500/10 p-4 text-sm text-red-200">
            {t('create.noKey', { var: 'VITE_GOOGLE_API_KEY' })}
          </div>
        )}

        <div className="mt-4 text-center">
          <Link to="/history" className="btn-outline px-4 py-2 text-sm">
            {t('create.history', { n: historyCount })}
          </Link>
        </div>

        <form onSubmit={onSubmit} className="mt-8 space-y-5 rounded-3xl border border-cocoa-600 bg-cocoa-800/60 p-5">
          <div>
            <label className="mb-2 block text-sm text-gold-300">{t('create.eventType')}</label>
            <div className="grid grid-cols-5 gap-1.5">
              {EVENT_TYPES.map((x) => (
                <button
                  type="button"
                  key={x.id}
                  onClick={() => setEventType(x.id)}
                  className={`rounded-xl border px-1 py-2.5 text-center text-xs transition ${
                    eventType === x.id ? 'border-gold-500 bg-gold-500/15 text-gold-300' : 'border-cocoa-600 text-ivory/60'
                  }`}
                >
                  <span className="block text-xl">{x.icon}</span>
                  {t('type.' + x.id)}
                </button>
              ))}
            </div>
            {eventType === 'other' && (
              <input
                className="input-dark mt-3 py-2.5 text-sm"
                placeholder={t('create.customType')}
                value={customType}
                onChange={(e) => setCustomType(e.target.value)}
              />
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm text-gold-300">{t('create.eventName')}</label>
            <input
              className="input-dark"
              placeholder={t('create.eventPh')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm text-gold-300">{t('create.date')}</label>
            <input type="date" className="input-dark" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>

          <div>
            <label className="mb-1.5 block text-sm text-gold-300">{t('create.folder')}</label>
            <input
              className="input-dark"
              inputMode="url"
              placeholder="https://drive.google.com/drive/folders/..."
              value={folderLink}
              onChange={(e) => setFolderLink(e.target.value)}
            />
            <p className="mt-1.5 text-xs text-ivory/40">
              {t('create.folderHint')}
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm text-gold-300">{t('create.cover')}</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                ['auto', t('create.coverAuto')],
                ['custom', t('create.coverCustom')],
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
            <label className="mb-2 block text-sm text-gold-300">{t('create.theme')}</label>
            <div className="grid grid-cols-3 gap-2">
              {THEME_PRESETS.map((p) => {
                const active = theme.mode === 'preset' && theme.presetId === p.id;
                return (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => setTheme((prev) => ({ ...prev, mode: 'preset', presetId: p.id }))}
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
                    {t('theme.' + p.id)}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setTheme((prev) => ({ ...prev, mode: 'custom' }))}
              className={`mt-2 w-full rounded-xl border px-3 py-2.5 text-sm transition ${
                theme.mode === 'custom' ? 'border-gold-500 bg-gold-500/15 text-gold-300' : 'border-cocoa-600 text-ivory/60'
              }`}
            >
              {t('create.custom')}
            </button>

            {theme.mode === 'custom' && (
              <div className="mt-3 grid grid-cols-2 gap-3">
                {[
                  ['bg', t('create.bgColor')],
                  ['accent', t('create.accentColor')],
                ].map(([key, label]) => (
                  <label key={key} className="block text-xs text-ivory/60">
                    {label}
                    <input
                      type="color"
                      value={theme[key]}
                      onChange={(e) => setTheme((prev) => ({ ...prev, [key]: e.target.value }))}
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
                  <p className="mt-1 font-serif text-lg text-ivory">{title.trim() || t('create.previewEvent')}</p>
                  <div className="mx-auto mt-2 flex max-w-[220px] gap-2">
                    <span className="flex-1 rounded-full bg-gold-500 py-1.5 text-xs font-medium text-ongold">{t('hero.view')}</span>
                    <span className="flex-1 rounded-full border border-gold-500/60 py-1.5 text-xs text-gold-300">{t('hero.download')}</span>
                  </div>
                </div>
              );
            })()}
          </div>

          <details className="rounded-xl border border-cocoa-600 bg-cocoa-900/40 p-4">
            <summary className="cursor-pointer text-sm text-gold-300">
              {t('create.studioInfo')}
            </summary>
            <div className="mt-4 space-y-3">
              {STUDIO_FIELDS.map(([key, ph]) => (
                <div key={key}>
                  <label className="mb-1 block text-xs text-ivory/60">{t('field.' + key)}</label>
                  <input
                    className="input-dark py-2.5 text-sm"
                    placeholder={ph}
                    value={studio[key] || ''}
                    onChange={(e) => setStudio((s) => ({ ...s, [key]: e.target.value }))}
                  />
                </div>
              ))}
              <p className="text-xs text-ivory/40">
                {t('create.studioNote')}
              </p>
            </div>
          </details>

          <label className="flex items-start gap-3 rounded-xl border border-cocoa-600 p-3 text-sm text-ivory/80">
            <input
              type="checkbox"
              checked={externalBrowser}
              onChange={(e) => setExternalBrowser(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[rgb(var(--c-gold-500))]"
            />
            <span>
              {t('create.external')}
              <span className="block text-xs text-ivory/40">{t('create.externalHint')}</span>
            </span>
          </label>

          {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

          <button type="submit" className="btn-gold w-full py-4 text-base">
            {t('create.submit')}
          </button>
        </form>

        {resultUrl && (
          <div className="mt-8 rounded-3xl border border-gold-500/40 bg-cocoa-800 p-5 text-center">
            <p className="font-serif text-xl text-gold-300">{t('create.done')}</p>

            <div className="mt-4 max-h-24 overflow-y-auto break-all rounded-xl bg-cocoa-900 p-3 text-left text-xs text-ivory/60">
              {resultUrl}
            </div>

            <p className="mt-3 text-xs text-ivory/50">
              {t('create.noScan')}
            </p>

            <div className="mt-4 space-y-3">
              <a
                href={`https://line.me/R/share?text=${encodeURIComponent(t('create.lineText', { title: title.trim() ? ' ' + title.trim() : '', url: resultUrl }))}`}
                target="_blank"
                rel="noreferrer"
                className="btn-gold w-full"
              >
                {t('create.sendLine')}
              </a>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={onCopy} className="btn-outline">
                  {copied ? t('create.copied') : t('create.copy')}
                </button>
                <a href={resultUrl} target="_blank" rel="noreferrer" className="btn-outline">
                  {t('create.preview')}
                </a>
              </div>
            </div>

            <details className="mt-5 rounded-xl border border-cocoa-600 p-3 text-center">
              <summary className="cursor-pointer text-sm text-ivory/60">{t('create.showQr')}</summary>
              <div className="mt-4 flex flex-col items-center">
                <QRImage value={resultUrl} size={200} />
                <button
                  className="btn-outline mt-4"
                  onClick={() => qrPng && downloadDataUrl(qrPng, 'gallery-qr.png')}
                >
                  {t('create.dlQr')}
                </button>
              </div>
            </details>
          </div>
        )}
      </div>
    </div>
  );
}
