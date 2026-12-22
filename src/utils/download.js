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

/** ปิดการรวมไฟล์ใน RAM สำหรับ Batch บน iOS เพื่อกันค้าง (ใช้ Share Sheet เฉพาะโหลดรูปเดียว) */
export const shouldUseShareSheet = () => false;

export function formatBytes(n) {
  if (!n) return '';
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(n < 10 * 1024 * 1024 ? 1 : 0)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

/** บันทึกไฟล์และคืนหน่วยความจำ (RAM) ทันที */
export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  // หน่วงเล็กน้อยให้เบราว์เซอร์เริ่มรับไฟล์แล้วสั่ง revokeObjectURL ทันทีเพื่อล้าง RAM บน iOS
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/** ดึงไฟล์ 1 ไฟล์เป็น Blob พร้อมระบบ Timeout 15 วินาที */
export async function fetchBlob(id, signal, timeoutMs = 15000) {
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error('Timeout')), timeoutMs);

    const onParentAbort = () => controller.abort(signal?.reason);
    if (signal) {
      if (signal.aborted) {
        clearTimeout(timer);
        throw new DOMException('Aborted', 'AbortError');
      }
      signal.addEventListener('abort', onParentAbort, { once: true });
    }

    try {
      // eslint-disable-next-line no-await-in-loop
      const res = await fetch(mediaUrl(id), { signal: controller.signal });
      if (!res.ok) {
        const e = new Error(`HTTP ${res.status}`);
        e.status = res.status;
        throw e;
      }
      // eslint-disable-next-line no-await-in-loop
      const blob = await res.blob();
      clearTimeout(timer);
      signal?.removeEventListener('abort', onParentAbort);
      return blob;
    } catch (e) {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onParentAbort);
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      lastErr = e;
      if (e.status === 403 || e.status === 404) break;
      // eslint-disable-next-line no-await-in-loop
      await sleep(700);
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
  if (isIos() && canShareFiles()) {
    try {
      const f = asImageFile(blob, file);
      if (navigator.canShare({ files: [f] })) {
        await navigator.share({ files: [f] });
        return;
      }
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  saveBlob(blob, file.name);
}

/** ดาวน์โหลดแบบคิวเรียงทีละ 1 รูป + หน่วงเวลา 700ms + ข้ามอัตโนมัติหากรูปไหนเกิน 15 วินาที */
export async function saveSequential(files, { onProgress, signal } = {}) {
  let done = 0;
  let skipped = 0;
  const total = files.length;

  for (const file of files) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    done += 1;
    onProgress?.(done, total, file.name, skipped);

    try {
      // eslint-disable-next-line no-await-in-loop
      const blob = await fetchBlob(file.id, signal, 15000);
      saveBlob(blob, file.name);
    } catch (e) {
      if (signal?.aborted || e.name === 'AbortError') {
        throw new DOMException('Aborted', 'AbortError');
      }
      // หากเกิด Error 403 โควตาเต็มให้หยุดทันที แต่ถ้ารูปเดียวเสียหรือหมดเวลา 15 วินาที ให้ข้ามไปรูปถัดไปไม่ให้ค้าง
      if (e.status === 403) throw e;
      skipped += 1;
    }

    if (done < total) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      // eslint-disable-next-line no-await-in-loop
      await sleep(700); // หน่วงเวลา 700ms กัน Safari/Chrome บล็อกป๊อปอัป
    }
  }
  return { done, skipped };
}

/** แบ่งชุดละ 10 รูป */
export function chunkFiles(files, maxCount = 10) {
  const chunks = [];
  for (let i = 0; i < files.length; i += maxCount) {
    chunks.push(files.slice(i, i + maxCount));
  }
  return chunks;
}
