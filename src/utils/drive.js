// ฟังก์ชันช่วยเหลือเกี่ยวกับ Google Drive (v3 REST API)
import { i18nError } from '../i18n/index.jsx';
const API_BASE = 'https://www.googleapis.com/drive/v3/files';
const API_KEY = import.meta.env.VITE_GOOGLE_API_KEY;

export const hasApiKey = () => Boolean(API_KEY && !API_KEY.includes('ใส่_API_KEY'));

/** ดึง Folder ID จากลิงก์เต็มของ Google Drive (หรือรับ ID ตรงๆ ก็ได้) */
export function extractFolderId(input) {
  if (!input) return '';
  const s = String(input).trim();
  let m = s.match(/\/folders\/([a-zA-Z0-9_-]{10,})/);
  if (m) return m[1];
  m = s.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (m) return m[1];
  if (/^[a-zA-Z0-9_-]{15,}$/.test(s)) return s;
  return '';
}

/** ดึง File ID จากลิงก์แชร์ไฟล์ Google Drive */
export function extractFileId(input) {
  if (!input) return '';
  const s = String(input).trim();
  let m = s.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
  if (m) return m[1];
  m = s.match(/\/d\/([a-zA-Z0-9_-]{10,})/);
  if (m) return m[1];
  m = s.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (m) return m[1];
  return '';
}

/** แปลงลิงก์แชร์ไฟล์ Google Drive -> Direct Image URL (ลิงก์รูปทั่วไปคืนค่าเดิม) */
export function toDirectImageUrl(input, size = 'w1600') {
  if (!input || !String(input).trim()) return '';
  const s = String(input).trim();
  if (/drive\.google\.com|docs\.google\.com/.test(s)) {
    const id = extractFileId(s);
    if (id) return `https://lh3.googleusercontent.com/d/${id}=${size}`;
  }
  return s;
}

/** ลิงก์สำรองกรณีรูปหลักโหลดไม่ขึ้น */
export function fallbackFileImage(id, size = 1600) {
  return `https://drive.google.com/thumbnail?id=${id}&sz=w${size}`;
}

/** URL รูปย่อ/รูปขนาดต่างๆ ของไฟล์ที่ได้จาก API */
export function thumbUrl(file, size = 600) {
  if (file.thumbnailLink) {
    return file.thumbnailLink.replace(/=[sw]\d+.*$/, `=w${size}`);
  }
  return fallbackFileImage(file.id, size);
}

/** URL ดึงไฟล์ต้นฉบับ (ไบต์จริง) ผ่าน Drive API — ใช้ดาวน์โหลดตรงจากเว็บโดยไม่ต้องเด้งไป Drive */
export function mediaUrl(id) {
  return `${API_BASE}/${id}?alt=media&supportsAllDrives=true&key=${API_KEY || ''}`;
}

/** ลิงก์ดาวน์โหลดไฟล์ต้นฉบับผ่านหน้า Drive (ใช้สำรองเมื่อดาวน์โหลดตรงไม่สำเร็จ) */
export function downloadUrl(id) {
  return `https://drive.google.com/uc?export=download&id=${id}`;
}

/** ลิงก์เปิดโฟลเดอร์ใน Google Drive */
export function folderUrl(id) {
  return `https://drive.google.com/drive/folders/${id}`;
}

/** ตัดตัวเลขนำหน้าชื่อโฟลเดอร์ เช่น "01_พิธีเช้า" -> "พิธีเช้า" */
export function cleanFolderName(name = '') {
  const cleaned = name.replace(/^\s*\d+\s*[_\-.)\s]+\s*/, '').trim();
  return cleaned || name;
}

async function driveList(params) {
  let pageToken = '';
  const all = [];
  do {
    const qs = new URLSearchParams({
      ...params,
      key: API_KEY || '',
      pageSize: '1000',
      supportsAllDrives: 'true',
      includeItemsFromAllDrives: 'true',
    });
    if (pageToken) qs.set('pageToken', pageToken);
    const res = await fetch(`${API_BASE}?${qs.toString()}`);
    if (!res.ok) {
      let detail = '';
      let reasons = '';
      try {
        const j = await res.json();
        detail = j?.error?.message || '';
        const r1 = (j?.error?.errors || []).map((e) => e.reason);
        const r2 = (j?.error?.details || []).map((d) => d.reason).filter(Boolean);
        reasons = [...r1, ...r2].join(', ');
      } catch (_) {
        /* ignore */
      }
      const code = `[${res.status}${reasons ? ` ${reasons}` : ''}]`;
      const has = (k) => reasons.includes(k) || detail.includes(k);

      if (has('API_KEY_HTTP_REFERRER_BLOCKED') || /referer|referrer/i.test(detail))
        throw i18nError('derr.referrer', { origin: window.location.origin, code });
      if (has('API_KEY_SERVICE_BLOCKED') || has('API_KEY_INVALID') || res.status === 400)
        throw i18nError('derr.keyBlocked', { code });
      if (has('accessNotConfigured') || has('SERVICE_DISABLED')) throw i18nError('derr.notEnabled', { code });
      if (has('rateLimitExceeded') || has('userRateLimitExceeded') || has('dailyLimit') || res.status === 429)
        throw i18nError('derr.rate', { code });
      if (res.status === 404) throw i18nError('derr.notFound', { code });
      if (res.status === 403) throw i18nError('derr.forbidden', { code });
      if (detail) throw new Error(`${detail} ${code}`);
      throw i18nError('derr.unknown', { code });
    }
    const data = await res.json();
    all.push(...(data.files || []));
    pageToken = data.nextPageToken || '';
  } while (pageToken);
  return all;
}

/** ค้นหาโฟลเดอร์ย่อยทั้งหมด เรียงตามชื่อ */
export async function listSubfolders(parentId) {
  return sortByName(await driveList({
    q: `'${parentId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
    orderBy: 'name',
    fields: 'nextPageToken, files(id, name)',
  }));
}

/** เรียงชื่อแบบธรรมชาติ: IMG_2 มาก่อน IMG_10, 01_ มาก่อน 02_ (orderBy ของ Drive เรียงตามตัวอักษรล้วน) */
const collator = new Intl.Collator(['th', 'en'], { numeric: true, sensitivity: 'base' });
export const sortByName = (list) =>
  [...list].sort((a, b) => collator.compare(a.name || '', b.name || '') || (a.id < b.id ? -1 : 1));

/** ดึงรูปภาพในโฟลเดอร์ เรียงตามชื่อไฟล์ */
export async function listImages(folderId) {
  return sortByName(await fetchImages(folderId));
}

function fetchImages(folderId) {
  return driveList({
    q: `'${folderId}' in parents and mimeType contains 'image/' and trashed = false`,
    orderBy: 'name',
    fields: 'nextPageToken, files(id, name, size, mimeType, thumbnailLink, imageMediaMetadata(width, height, rotation))',
  });
}
