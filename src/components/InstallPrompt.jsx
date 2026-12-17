import { useEffect, useState } from 'react';

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

const isIos = () => /iphone|ipad|ipod/i.test(window.navigator.userAgent);

/** ปุ่ม/คำแนะนำติดตั้งแอปลงหน้าจอมือถือ (แสดงเฉพาะเมื่อยังไม่ได้ติดตั้ง) */
export default function InstallPrompt() {
  const [deferred, setDeferred] = useState(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (isStandalone()) {
      setInstalled(true);
      return undefined;
    }
    const onPrompt = (e) => {
      e.preventDefault();
      setDeferred(e);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed) return null;

  if (deferred) {
    return (
      <button
        className="btn-outline mx-auto mt-6 flex"
        onClick={async () => {
          deferred.prompt();
          await deferred.userChoice;
          setDeferred(null);
        }}
      >
        📲 ติดตั้งเป็นแอปบนมือถือ
      </button>
    );
  }

  if (isIos()) {
    return (
      <p className="mx-auto mt-6 max-w-xs rounded-xl border border-gold-500/30 bg-cocoa-800/60 px-4 py-3 text-center text-xs leading-relaxed text-ivory/70">
        📲 ติดตั้งเป็นแอป: กดปุ่ม <b className="text-gold-300">แชร์</b> ใน Safari แล้วเลือก{' '}
        <b className="text-gold-300">"เพิ่มไปยังหน้าจอโฮม"</b>
      </p>
    );
  }

  return null;
}
