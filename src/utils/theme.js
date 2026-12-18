// ระบบธีมสีของหน้าแกลลอรี่ — สร้างชุดสีทั้งหมดจาก "สีพื้นหลัง" และ "สีเน้น" เพียง 2 สี

/** ธีมสำเร็จรูปให้ช่างภาพเลือก (แก้/เพิ่มได้ตามต้องการ) */
export const THEME_PRESETS = [
  { id: 'choco', name: 'ช็อกโกแลต', bg: '#1a120d', accent: '#c9a96a' },
  { id: 'black', name: 'ดำสนิท', bg: '#0d0d0d', accent: '#c9a96a' },
  { id: 'graphite', name: 'เทากราไฟต์', bg: '#202327', accent: '#c9ced6' },
  { id: 'navy', name: 'กรมท่า', bg: '#101a2c', accent: '#d4b46a' },
  { id: 'forest', name: 'เขียวเข้ม', bg: '#12251d', accent: '#cdb36e' },
  { id: 'wine', name: 'ไวน์แดง', bg: '#2a1118', accent: '#d9b37a' },
  { id: 'cream', name: 'ครีม', bg: '#f8f3ea', accent: '#a8803a' },
  { id: 'rose', name: 'ชมพูนู้ด', bg: '#f7ece6', accent: '#b0705a' },
  { id: 'white', name: 'ขาว', bg: '#ffffff', accent: '#8a6a2e' },
];

export const DEFAULT_THEME_ID = 'choco';

const isHex = (s) => typeof s === 'string' && /^#[0-9a-fA-F]{6}$/.test(s);

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const triplet = (arr) => arr.join(' ');
const toHex = (arr) => `#${arr.map((v) => v.toString(16).padStart(2, '0')).join('')}`;

/** สร้างตัวแปร CSS ทั้งชุดจากสีพื้นหลังและสีเน้น (รองรับทั้งพื้นเข้มและพื้นสว่าง) */
export function buildThemeVars(bg, accent) {
  const light = luminance(bg) > 0.4;
  const B = '#000000';
  const W = '#ffffff';
  const vars = {};

  if (light) {
    vars['--c-cocoa-950'] = triplet(mix(bg, B, 0.06));
    vars['--c-cocoa-900'] = triplet(hexToRgb(bg));
    vars['--c-cocoa-800'] = triplet(mix(bg, W, 0.6));
    vars['--c-cocoa-700'] = triplet(mix(bg, B, 0.07));
    vars['--c-cocoa-600'] = triplet(mix(bg, B, 0.16));
    vars['--c-ivory'] = triplet(mix(bg, B, 0.88));
    vars['--c-gold-300'] = triplet(mix(accent, B, 0.28));
    vars['--c-gold-400'] = triplet(mix(accent, B, 0.12));
    vars['--c-gold-600'] = triplet(mix(accent, B, 0.25));
  } else {
    vars['--c-cocoa-950'] = triplet(mix(bg, B, 0.45));
    vars['--c-cocoa-900'] = triplet(hexToRgb(bg));
    vars['--c-cocoa-800'] = triplet(mix(bg, W, 0.06));
    vars['--c-cocoa-700'] = triplet(mix(bg, W, 0.12));
    vars['--c-cocoa-600'] = triplet(mix(bg, W, 0.22));
    vars['--c-ivory'] = '246 241 231';
    vars['--c-gold-300'] = triplet(mix(accent, W, 0.4));
    vars['--c-gold-400'] = triplet(mix(accent, W, 0.18));
    vars['--c-gold-600'] = triplet(mix(accent, B, 0.2));
  }
  vars['--c-gold-500'] = triplet(hexToRgb(accent));
  vars['--c-on-gold'] = luminance(accent) > 0.45 ? '26 18 13' : '255 255 255';
  vars.themeColor = toHex(hexToRgb(bg));
  return vars;
}

/**
 * แปลงค่าธีมที่ฝังในลิงก์ (t) เป็นตัวแปรสี
 * t = 'navy' (ชื่อธีมสำเร็จรูป) หรือ ['#bg', '#accent'] (กำหนดสีเอง) — ไม่มี/ผิดรูปแบบ = ธีมเริ่มต้น
 */
export function resolveTheme(t) {
  let bg;
  let accent;
  if (Array.isArray(t) && isHex(t[0]) && isHex(t[1])) {
    [bg, accent] = t;
  } else {
    const p = THEME_PRESETS.find((x) => x.id === t) || THEME_PRESETS[0];
    ({ bg, accent } = p);
  }
  return buildThemeVars(bg, accent);
}

/** ค่า t ที่จะฝังในลิงก์: ถ้าเป็นธีมเริ่มต้นไม่ต้องฝัง (ลิงก์สั้นลง) */
export function packTheme(sel) {
  if (sel.mode === 'custom') return [sel.bg, sel.accent];
  return sel.presetId === DEFAULT_THEME_ID ? undefined : sel.presetId;
}

/** นำตัวแปรสีไปใช้กับทั้งหน้าเว็บ (รวมพื้นหลัง body) แล้วคืนฟังก์ชันล้างค่า */
export function applyThemeToDocument(vars) {
  const root = document.documentElement;
  const keys = Object.keys(vars).filter((k) => k.startsWith('--'));
  keys.forEach((k) => root.style.setProperty(k, vars[k]));
  const meta = document.querySelector('meta[name="theme-color"]');
  const prev = meta ? meta.getAttribute('content') : null;
  if (meta && vars.themeColor) meta.setAttribute('content', vars.themeColor);
  return () => {
    keys.forEach((k) => root.style.removeProperty(k));
    if (meta && prev) meta.setAttribute('content', prev);
  };
}

/** ตัวแปรสีสำหรับใส่ใน style={...} ของ element ใดๆ (ใช้ทำตัวอย่างสีย่อส่วน) */
export function themeStyle(vars) {
  const out = {};
  Object.keys(vars).forEach((k) => {
    if (k.startsWith('--')) out[k] = vars[k];
  });
  return out;
}
