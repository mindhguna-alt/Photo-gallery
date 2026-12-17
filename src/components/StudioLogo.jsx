import { useState } from 'react';
import defaultStudio from '../config/studioConfig.js';
import { toDirectImageUrl } from '../utils/drive.js';

/** แสดงโลโก้สตูดิโอ ถ้าไม่มีโลโก้หรือโหลดไม่ได้ จะแสดงชื่อสตูดิโอเป็นตัวอักษรหรูหราแทน */
export default function StudioLogo({ studio = defaultStudio, size = 'lg', className = '' }) {
  const [failedUrl, setFailedUrl] = useState('');
  const logo = toDirectImageUrl(studio.logoUrl, 'w600');

  if (logo && failedUrl !== logo) {
    return (
      <img
        src={logo}
        alt={studio.studioName}
        onError={() => setFailedUrl(logo)}
        className={`mx-auto object-contain ${size === 'lg' ? 'h-20' : 'h-12'} ${className}`}
      />
    );
  }
  return (
    <div className={`text-center ${className}`}>
      <p
        className={`font-serif font-medium uppercase tracking-[0.3em] text-gold-400 ${
          size === 'lg' ? 'text-2xl md:text-3xl' : 'text-lg'
        }`}
      >
        {studio.studioName}
      </p>
      {studio.tagline && (
        <p className="mt-1 text-[10px] uppercase tracking-[0.35em] text-ivory/60">{studio.tagline}</p>
      )}
    </div>
  );
}
