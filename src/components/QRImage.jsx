import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

/** สร้างรูป QR Code จากข้อความ/ลิงก์ (ได้เป็น data URL PNG) */
export function useQrDataUrl(text, width = 600) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let cancel = false;
    if (!text) {
      setUrl('');
      return undefined;
    }
    QRCode.toDataURL(text, {
      width,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#1a120d', light: '#ffffff' },
    })
      .then((u) => !cancel && setUrl(u))
      .catch(() => !cancel && setUrl(''));
    return () => {
      cancel = true;
    };
  }, [text, width]);
  return url;
}

export function downloadDataUrl(dataUrl, filename) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export default function QRImage({ value, size = 180, className = '' }) {
  const src = useQrDataUrl(value);
  if (!src) return <div style={{ width: size, height: size }} className={`rounded-lg bg-white/10 ${className}`} />;
  return (
    <img
      src={src}
      alt="QR Code"
      width={size}
      height={size}
      className={`rounded-lg bg-white ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
