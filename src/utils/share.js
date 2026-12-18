// เข้ารหัส/ถอดรหัสข้อมูลแกลลอรี่ฝังใน URL ด้วย LZ-String (ไม่ต้องใช้ฐานข้อมูล)
import LZString from 'lz-string';

/**
 * payload = { n: ชื่องาน, d: วันที่ (YYYY-MM-DD), f: Folder ID หลัก, c: File ID รูปปก (ถ้าไม่ใส่ = ใช้รูปแรกในโฟลเดอร์) }
 */
export function encodePayload(payload) {
  return LZString.compressToEncodedURIComponent(JSON.stringify(payload));
}

export function decodePayload(str) {
  if (!str) return null;
  try {
    const json = LZString.decompressFromEncodedURIComponent(str);
    const obj = JSON.parse(json);
    if (obj && obj.f) return obj;
    return null;
  } catch (_) {
    return null;
  }
}

export function buildGalleryUrl(payload, { externalBrowser = false } = {}) {
  // openExternalBrowser=1 : เมื่อเปิดลิงก์จากแชต Line จะเด้งไปเปิดใน Safari/Chrome (ดาวน์โหลดรูปได้เสถียรกว่า)
  return `${window.location.origin}/g?d=${encodePayload(payload)}${externalBrowser ? '&openExternalBrowser=1' : ''}`;
}

// ---------- ข้อมูลสตูดิโอที่ฝังในลิงก์ (ช่างภาพแต่ละคนมีของตัวเอง) ----------
const STUDIO_KEYS = {
  studioName: 'sn',
  tagline: 'tg',
  logoUrl: 'lg',
  lineId: 'li',
  lineUrl: 'lu',
  phone: 'ph',
  facebookName: 'fn',
  facebookUrl: 'fu',
  instagramUrl: 'iu',
};

/** ย่อข้อมูลสตูดิโอให้สั้น (เก็บเฉพาะช่องที่กรอก) เพื่อฝังใน payload.s */
export function packStudio(studio = {}) {
  const out = {};
  Object.entries(STUDIO_KEYS).forEach(([k, short]) => {
    const v = String(studio[k] || '').trim();
    if (v) out[short] = v;
  });
  return out;
}

/** ข้อมูลสตูดิโอที่ใช้แสดงผลจริง: ถ้าลิงก์มีข้อมูลฝังไว้ใช้ข้อมูลนั้น ไม่มีก็ใช้ค่าเริ่มต้นจาก studioConfig.js */
export function resolveStudio(payload, defaults) {
  if (!payload || !payload.s) return defaults;
  const out = {};
  Object.entries(STUDIO_KEYS).forEach(([k, short]) => {
    out[k] = payload.s[short] || '';
  });
  if (!out.studioName) out.studioName = defaults.studioName;
  if (!out.lineUrl && out.lineId) out.lineUrl = `https://line.me/ti/p/~${out.lineId}`;
  return out;
}

/** จัดรูปแบบวันที่ตามภาษา (ไทย = พ.ศ., อังกฤษ = ค.ศ.) */
export function formatDate(dateStr, lang = 'th') {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(lang === 'en' ? 'en-GB' : 'th-TH', { day: 'numeric', month: 'long', year: 'numeric' });
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (_) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }
}
