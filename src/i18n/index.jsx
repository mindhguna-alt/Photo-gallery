import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { th, en } from './dict.js';

// ระบบสลับภาษา ไทย / อังกฤษ — ภาษาเริ่มต้นคือภาษาไทย และจำค่าที่ผู้ใช้เลือกไว้ในเบราว์เซอร์
const DICTS = { th, en };
const STORAGE_KEY = 'lang';
export const DEFAULT_LANG = 'th';

let current = DEFAULT_LANG;
try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === 'th' || saved === 'en') current = saved;
} catch (_) {
  /* ignore */
}

export const getLang = () => current;

/** แปลข้อความตามภาษาปัจจุบัน (ใช้ได้ทั้งในคอมโพเนนต์และฟังก์ชันทั่วไป) */
export function t(key, params) {
  const s = DICTS[current][key] ?? DICTS[DEFAULT_LANG][key] ?? key;
  return params ? s.replace(/\{(\w+)\}/g, (m, k) => (params[k] !== undefined ? params[k] : '')) : s;
}

/** สร้าง Error ที่เก็บรหัสข้อความไว้ เพื่อให้หน้าจอแปลใหม่ได้เมื่อสลับภาษา */
export function i18nError(key, params) {
  const e = new Error(t(key, params));
  e.i18n = { key, params };
  return e;
}

/** ข้อความของ error ตามภาษาปัจจุบัน */
export const errorText = (e, fallbackKey = 'gallery.errGeneric') =>
  e?.i18n ? t(e.i18n.key, e.i18n.params) : e?.message || t(fallbackKey);

const Ctx = createContext({ lang: DEFAULT_LANG, setLang: () => {}, t });

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(current);

  const setLang = useCallback((l) => {
    if (l !== 'th' && l !== 'en') return;
    current = l;
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch (_) {
      /* ignore */
    }
    setLangState(l);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);
