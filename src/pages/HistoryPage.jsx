import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import StudioLogo from '../components/StudioLogo.jsx';
import LangSwitch from '../components/LangSwitch.jsx';
import { useI18n } from '../i18n/index.jsx';
import { formatDate, copyText } from '../utils/share.js';
import { EVENT_TYPES, loadHistory, removeHistory, updateHistoryType } from '../utils/history.js';

export default function HistoryPage() {
  const { t, lang } = useI18n();
  const [list, setList] = useState(loadHistory);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [copied, setCopied] = useState('');

  const counts = useMemo(() => {
    const c = { all: list.length };
    EVENT_TYPES.forEach((x) => (c[x.id] = list.filter((h) => h.type === x.id).length));
    return c;
  }, [list]);

  const shown = list.filter(
    (h) => (filter === 'all' || h.type === filter) && (!q.trim() || h.title.toLowerCase().includes(q.trim().toLowerCase())),
  );
  // จัดกลุ่มตามประเภทงาน
  const groups = EVENT_TYPES.map((x) => ({ ...x, items: shown.filter((h) => h.type === x.id) })).filter((g) => g.items.length);

  const typeLabel = (h) => (h.type === 'other' && h.customType ? h.customType : t('type.' + h.type));

  const onCopy = async (h) => {
    if (await copyText(h.url)) {
      setCopied(h.folder);
      setTimeout(() => setCopied(''), 2000);
    }
  };
  const onDelete = (h) => {
    if (window.confirm(t('hist.confirmDelete', { title: h.title }))) setList(removeHistory(h.folder));
  };
  const onChangeType = (h, type) => setList(updateHistoryType(h.folder, type, type === 'other' ? h.customType || '' : ''));

  const chip = (id, label, n) => (
    <button
      key={id}
      onClick={() => setFilter(id)}
      className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm transition ${
        filter === id ? 'bg-gold-500 font-medium text-ongold' : 'border border-cocoa-600 text-ivory/70'
      }`}
    >
      {label} <span className="opacity-60">{n}</span>
    </button>
  );

  return (
    <div className="relative min-h-screen px-4 py-10">
      <LangSwitch className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] z-20" />
      <div className="mx-auto max-w-lg">
        <StudioLogo size="lg" />
        <h1 className="mt-8 text-center font-serif text-2xl text-gold-300">{t('hist.title')}</h1>
        <p className="mt-1 text-center text-sm text-ivory/50">{t('hist.subtitle')}</p>
        <div className="mt-5 text-center">
          <Link to="/" className="btn-outline">{t('hist.back')}</Link>
        </div>

        {list.length === 0 ? (
          <p className="mt-16 text-center text-sm text-ivory/50">{t('hist.empty')}</p>
        ) : (
          <>
            <div className="no-scrollbar mt-6 flex gap-2 overflow-x-auto">
              {chip('all', t('hist.all'), counts.all)}
              {EVENT_TYPES.map((x) => chip(x.id, `${x.icon} ${t('type.' + x.id)}`, counts[x.id]))}
            </div>
            <input className="input-dark mt-4 py-2.5 text-sm" placeholder={t('hist.search')} value={q} onChange={(e) => setQ(e.target.value)} />

            {groups.length === 0 && <p className="mt-10 text-center text-sm text-ivory/50">{t('hist.none')}</p>}

            {groups.map((g) => (
              <section key={g.id} className="mt-8">
                <h2 className="mb-3 font-serif text-lg text-gold-300">
                  {g.icon} {g.id === 'other' ? t('type.other') : t('type.' + g.id)} <span className="text-sm text-ivory/40">({g.items.length})</span>
                </h2>
                <div className="space-y-3">
                  {g.items.map((h) => (
                    <div key={h.folder} className="rounded-2xl border border-cocoa-600 bg-cocoa-800/60 p-4">
                      <p className="font-serif text-lg text-ivory">{h.title}</p>
                      <p className="mt-0.5 text-xs text-ivory/50">
                        {formatDate(h.date, lang)}
                        {h.type === 'other' && h.customType ? ` · ${typeLabel(h)}` : ''}
                      </p>
                      <div className="mt-3 grid grid-cols-3 gap-2">
                        <a href={h.url} target="_blank" rel="noreferrer" className="btn-gold px-2 py-2 text-xs">{t('hist.open')}</a>
                        <button onClick={() => onCopy(h)} className="btn-outline px-2 py-2 text-xs">
                          {copied === h.folder ? t('create.copied') : t('create.copy')}
                        </button>
                        <a
                          href={`https://line.me/R/share?text=${encodeURIComponent(t('create.lineText', { title: ' ' + h.title, url: h.url }))}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-outline px-2 py-2 text-xs"
                        >
                          💬 LINE
                        </a>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <select
                          value={h.type}
                          onChange={(e) => onChangeType(h, e.target.value)}
                          aria-label={t('hist.changeType')}
                          className="rounded-lg border border-cocoa-600 bg-cocoa-900 px-2 py-1.5 text-xs text-ivory/70"
                        >
                          {EVENT_TYPES.map((x) => (
                            <option key={x.id} value={x.id}>{t('type.' + x.id)}</option>
                          ))}
                        </select>
                        <button onClick={() => onDelete(h)} className="text-xs text-red-400/80">{t('hist.delete')}</button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </>
        )}
        <p className="mt-10 text-center text-xs text-ivory/30">{t('hist.note')}</p>
      </div>
    </div>
  );
}
