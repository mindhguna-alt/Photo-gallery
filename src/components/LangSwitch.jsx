import { useI18n } from '../i18n/index.jsx';

/** ปุ่มสลับภาษา ไทย | EN */
export default function LangSwitch({ compact = false, className = '' }) {
  const { lang, setLang, t } = useI18n();
  return (
    <div
      role="group"
      aria-label={t('lang.aria')}
      className={`inline-flex shrink-0 overflow-hidden rounded-full border border-gold-500/50 bg-cocoa-900/60 backdrop-blur-sm ${className}`}
    >
      {[
        ['th', 'ไทย'],
        ['en', 'EN'],
      ].map(([key, label]) => (
        <button
          key={key}
          onClick={() => setLang(key)}
          aria-pressed={lang === key}
          className={`${compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3.5 py-1.5 text-xs'} transition ${
            lang === key ? 'bg-gold-500 font-medium text-ongold' : 'text-gold-300'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
