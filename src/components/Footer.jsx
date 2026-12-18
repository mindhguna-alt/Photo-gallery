import defaultStudio from '../config/studioConfig.js';

// ส่วนท้ายเว็บแบบเรียบง่าย (ข้อมูลติดต่อย้ายไปอยู่ที่หน้าปกแล้ว)
export default function Footer({ studio = defaultStudio }) {
  return (
    <footer className="mt-14 px-4 pb-10 text-center">
      <div className="mx-auto mb-4 h-px w-16 bg-gold-500/40" />
      <p className="font-serif text-sm uppercase tracking-[0.3em] text-gold-400">{studio.studioName}</p>
      <p className="mt-2 text-[11px] tracking-widest text-ivory/30">
        © {new Date().getFullYear()} {studio.studioName}
      </p>
    </footer>
  );
}
