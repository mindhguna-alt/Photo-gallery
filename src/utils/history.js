// ประวัติงานที่สร้างลิงก์ไว้ — เก็บในเบราว์เซอร์ของช่างภาพ (localStorage) ไม่มีฐานข้อมูล
export const EVENT_TYPES = [
  { id: 'wedding', icon: '💍' },
  { id: 'ordination', icon: '🪷' },
  { id: 'event', icon: '🎉' },
  { id: 'sattha', icon: '🙏' },
  { id: 'other', icon: '📁' },
];
export const DEFAULT_EVENT_TYPE = 'wedding';

const KEY = 'galleryHistory';

export function loadHistory() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch (_) {
    return [];
  }
}

function save(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch (_) {
    /* ignore */
  }
  return list;
}

/** บันทึกงาน (โฟลเดอร์เดียวกันจะอัปเดตรายการเดิม ไม่ซ้ำ) */
export function addHistory(entry) {
  const list = loadHistory().filter((h) => h.folder !== entry.folder);
  list.unshift({ ...entry, createdAt: Date.now() });
  return save(list.slice(0, 500));
}

export const removeHistory = (folder) => save(loadHistory().filter((h) => h.folder !== folder));

export const updateHistoryType = (folder, type, customType = '') =>
  save(loadHistory().map((h) => (h.folder === folder ? { ...h, type, customType } : h)));
