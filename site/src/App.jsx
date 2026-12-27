import { useCallback, useEffect, useRef, useState } from 'react';
import { call, isDemo, small } from './api.js';
import { SETTINGS } from './seed.js';
import { TEXT } from './text.js';
import { Flower } from './flower.jsx';
import Garden from './Garden.jsx';
import { Apps, Work, Pictures, TakeOne, Contact } from './sections.jsx';

const store = {
  get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* المتصفح مانع التخزين */ } },
};

/* يحسب الزائر مرة وحدة برقم عشوائي، بدون أي معلومة شخصية */
function visitorId() {
  let vid = store.get('kg-visitor');
  if (!vid) {
    vid = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
    store.set('kg-visitor', vid);
  }
  return vid;
}

let counted = false;
function countVisit() {
  if (counted) return;
  counted = true;
  if (location.hash === '#me') store.set('kg-me', true); // جهاز كوثر ما ينحسب
  if (store.get('kg-me')) return;
  call('POST', '/visit', { vid: visitorId() }).catch(() => {});
}

export default function App() {
  const [lang, setLang] = useState(() => store.get('kg-lang') || (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  const [data, setData] = useState(() => (isDemo ? null : store.get('kg-cache')));
  const [failed, setFailed] = useState(false);
  const [liked, setLiked] = useState(() => store.get('kg-liked') || {});
  const waiting = useRef(new Set());
  const t = TEXT[lang];
  const say = (v) => v?.[lang] || v?.[lang === 'en' ? 'ar' : 'en'] || '';

  const load = useCallback(() => {
    setFailed(false);
    call('GET', '/public').then((d) => { setData(d); if (!isDemo) store.set('kg-cache', d); }).catch(() => setFailed(true));
  }, []);
  useEffect(() => { load(); countVisit(); }, [load]);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;
    store.set('kg-lang', lang);
  }, [lang, t.dir]);

  const me = data?.settings || SETTINGS;
  const flowers = data?.flowers || [];
  const onPlant = (f) => setData((d) => ({ ...d, flowers: [f, ...(d?.flowers || [])] }));

  /* القلب يتغير فورًا، ولو فشل الإرسال يرجع مثل ما كان */
  async function like(kind, item) {
    const id = item._id;
    if (waiting.current.has(id)) return;
    waiting.current.add(id);
    const on = !liked[id];
    const paint = (state, likes) => {
      setLiked((l) => { const n = { ...l, [id]: state }; if (!state) delete n[id]; store.set('kg-liked', n); return n; });
      setData((d) => ({ ...d, [kind]: d[kind].map((x) => (x._id === id ? { ...x, likes } : x)) }));
    };
    const before = item.likes || 0;
    paint(on, Math.max(0, before + (on ? 1 : -1)));
    try {
      paint(on, (await call('POST', '/like', { kind, id, on, vid: visitorId() })).likes);
    } catch {
      paint(!on, before);
    }
    waiting.current.delete(id);
  }
  const heart = (kind) => ({ liked, onLike: (item) => like(kind, item) });
  const tabs = [
    ['work', true], ['pictures', data?.pictures?.length], ['garden', true], ['take', data?.downloads?.length], ['contact', true],
  ].filter(([, show]) => show);

  return (
    <>
      <a className="skip" href="#work">{t.skip}</a>
      <header className="tabs" id="top">
        <nav aria-label={t.nav}>{tabs.map(([k]) => <a key={k} className={'tab ' + k} href={'#' + k}>{t[k]}</a>)}</nav>
        <button className="tab lang" lang={lang === 'en' ? 'ar' : 'en'} aria-label={t.otherLabel} onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}>{t.other}</button>
      </header>
      <main>
        <section className="hero">
          <div className="hero-in">
            <div className="sheet">
              <i className="tape a" /><i className="tape b" />
              <h1>{say(me.name)}</h1>
              <p className="line">{say(me.line)}</p>
              <p className="acts"><a className="btn red" href="#work">{t.seeWork}</a><a className="btn" href="#garden">{t.draw}</a></p>
            </div>
            <aside className={'note' + (me.photo ? ' has-photo' : '')}>
              {me.photo && <figure className="polaroid"><i className="tape a" /><img src={small(me.photo.url, 500)} alt={say(me.name)} /></figure>}
              <div className="sticky">
                <p>{say(me.about)}</p>
                {me.skills?.length > 0 && <ul>{me.skills.map((s) => <li key={s} dir="auto">{s}</li>)}</ul>}
              </div>
            </aside>
          </div>
          <div className="lawn" aria-hidden="true">
            {flowers.slice(0, 18).map((f, i) => (
              <Flower key={f._id} flower={f} style={{ insetInlineStart: `${1 + ((i * 58.1) % 94)}%`, height: `${92 + ((i * 37) % 62)}px`, animationDelay: `${i * 40}ms` }} />
            ))}
            <svg className="grass" preserveAspectRatio="none" viewBox="0 0 1200 60"><path d={GRASS} /></svg>
          </div>
        </section>

        {isDemo && <p className="demo">{t.demo}</p>}
        {(me.apps || SETTINGS.apps).length > 0 && <Apps t={t} apps={me.apps || SETTINGS.apps} />}
        <Work t={t} say={say} projects={data?.projects} {...heart('projects')} failed={failed && !data} retry={load} />
        {data?.pictures?.length > 0 && <Pictures t={t} say={say} pictures={data.pictures} {...heart('pictures')} />}
        <Garden t={t} flowers={flowers} onPlant={onPlant} />
        {data?.downloads?.length > 0 && <TakeOne t={t} say={say} items={data.downloads} />}
        <Contact t={t} me={me} />
      </main>
      <footer><span>{say(me.name)}, {new Date().getFullYear()}</span><a href="#top">{t.top}</a></footer>
    </>
  );
}

const GRASS = (() => {
  let d = 'M0 60V34';
  for (let x = 0; x < 1200; x += 12) d += `L${x + 4} ${8 + ((x * 7) % 19)}L${x + 12} ${32 + ((x * 5) % 7)}`;
  return d + 'V60Z';
})();
