// ดาวน์โหลดไฟล์ต้นฉบับตรงจากเว็บ (ไม่ต้องเด้งไป Google Drive และไม่ใช้ ZIP)
// ใช้ Drive API (alt=media) ดึงไฟล์จริง แล้วบันทึกลงเครื่องเป็นรูปแยกไฟล์
import { mediaUrl } from './drive.js';
import { t } from '../i18n/index.jsx';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const isIos = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const isLineApp = () => /\bLine\//i.test(navigator.userAgent);

export const canShareFiles = () =>
  typeof navigator.canShare === 'function' && typeof navigator.share === 'function';

/** iPhone/iPad: ใช้เมนูแชร์ (กด "บันทึกรูปภาพ" ลงอัลบั้มได้ครั้งละหลายรูป) ที่เหลือใช้ดาวน์โหลดปกติ */
export const shouldUseShareSheet = () => isIos() && canShareFiles();

export function formatBytes(n) {
  if (!n) return '';
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(n < 10 * 1024 * 1024 ? 1 : 0)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/** ดึงไฟล์ 1 ไฟล์เป็น Blob (ลองซ้ำเมื่อเน็ตสะดุด) */
export async function fetchBlob(id, signal) {
  let lastErr;
  for (let t = 0; t < 3; t += 1) {
    try {
      // eslint-disable-next-line no-await-in-loop
      const res = await fetch(mediaUrl(id), { signal });
      if (!res.ok) {
        const e = new Error(`HTTP ${res.status}`);
        e.status = res.status;
        throw e;
      }
      // eslint-disable-next-line no-await-in-loop
      return await res.blob();
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      lastErr = e;
      if (e.status === 403 || e.status === 404) break; // ลองซ้ำไม่ช่วย
      // eslint-disable-next-line no-await-in-loop
      await sleep(700 * (t + 1));
    }
  }
  throw lastErr;
}

export function explainError(e) {
  if (e?.name === 'AbortError') return t('err.cancelled');
  if (e?.status === 403) return t('err.quota');
  if (e?.status === 404) return t('err.notFound');
  return t('err.generic');
}

const asImageFile = (blob, file) =>
  new File([blob], file.name, {
    type: blob.type && blob.type.startsWith('image/') ? blob.type : file.mimeType || 'image/jpeg',
  });

/** ดาวน์โหลดรูปเดียว */
export async function downloadOne(file) {
  const blob = await fetchBlob(file.id);
  if (shouldUseShareSheet()) {
    try {
      const f = asImageFile(blob, file);
      if (navigator.canShare({ files: [f] })) {
        await navigator.share({ files: [f] });
        return;
      }
    } catch (e) {
      if (e.name === 'AbortError') return; // ผู้ใช้กดปิดเมนูแชร์
      // แชร์ไม่ได้ ใช้ดาวน์โหลดปกติต่อ
    }
  }
  saveBlob(blob, file.name);
}

/** ดาวน์โหลดหลายรูปทีละไฟล์ต่อเนื่อง (คอมพิวเตอร์ / Android) */
export async function saveSequential(files, { onProgress, signal } = {}) {
  let done = 0;
  for (const file of files) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    // eslint-disable-next-line no-await-in-loop
    const blob = await fetchBlob(file.id, signal);
    saveBlob(blob, file.name);
    done += 1;
    onProgress?.(done, file.name);
    // eslint-disable-next-line no-await-in-loop
    await sleep(350); // เว้นจังหวะให้เบราว์เซอร์รับดาวน์โหลดต่อเนื่องได้
  }
}

/** iPhone/iPad: แบ่งเป็นชุดละไม่เกิน N รูป / ขนาดรวมไม่เกิน maxBytes */
export function chunkFiles(files, maxCount = 10, maxBytes = 80 * 1024 * 1024) {
  const chunks = [];
  let cur = [];
  let bytes = 0;
  files.forEach((f) => {
    const s = Number(f.size) || 4 * 1024 * 1024;
    if (cur.length && (cur.length >= maxCount || bytes + s > maxBytes)) {
      chunks.push(cur);
      cur = [];
      bytes = 0;
    }
    cur.push(f);
    bytes += s;
  });
  if (cur.length) chunks.push(cur);
  return chunks;
}

/** ดึงรูปชุดหนึ่งมาเตรียมไว้ในหน่วยความจำ (เป็น File พร้อมแชร์) */
export async function prepareFiles(files, signal) {
  const out = [];
  for (const f of files) {
    // eslint-disable-next-line no-await-in-loop
    const blob = await fetchBlob(f.id, signal);
    out.push(asImageFile(blob, f));
  }
  return out;
}
