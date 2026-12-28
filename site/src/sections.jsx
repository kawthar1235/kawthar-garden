import { useEffect, useRef, useState } from 'react';
import { call, downloadUrl, small } from './api.js';

export function Apps({ t, apps }) {
  const groups = [['code', t.codeTitle], ['design', t.designTitle]]
    .map(([kind, title]) => ({ kind, title, items: apps.filter((a) => a.kind === kind) }))
    .filter((g) => g.items.length);
  return (
    <section className="apps" id="apps">
      {groups.map((g) => (
        <div key={g.kind} className={'side ' + g.kind}>
          <h2>{g.title}</h2>
          <ul>
            {g.items.map((a) => (
              <li key={a.name} className={a.icon ? '' : 'word'}>
                {a.icon && <img src={small(a.icon.url, 240)} alt="" loading="lazy" />}
                <span dir="auto">{a.name}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

function Like({ t, name, item, liked, onLike }) {
  const on = Boolean(liked[item._id]);
  return (
    <button type="button" className="like" aria-pressed={on} aria-label={t.like(name)} onClick={() => onLike(item)}>
      <svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 20C4 14.5 1.5 11 1.5 7A5 5 0 0 1 12 5A5 5 0 0 1 22.5 7C22.5 11 20 14.5 12 20Z" /></svg>
      {item.likes > 0 && <span>{item.likes}</span>}
    </button>
  );
}

/* نافذة الصورة الكبيرة: بأبعادها الأصلية، والضغط عليها يعرضها بعرض الشاشة */
function Viewer({ t, label, items, i, setI, children }) {
  const box = useRef(null);
  const [wide, setWide] = useState(false);
  useEffect(() => { if (i >= 0 && !box.current.open) box.current.showModal(); setWide(false); }, [i]);
  const go = (n) => setI((v) => (v + n + items.length) % items.length);
  const now = items[i];
  return (
    <dialog ref={box} aria-label={label} onClose={() => setI(-1)} onClick={(e) => e.target === box.current && box.current.close()}
      onKeyDown={(e) => { const s = t.dir === 'rtl' ? -1 : 1; if (e.key === 'ArrowRight') go(s); if (e.key === 'ArrowLeft') go(-s); }}>
      {now && (
        <div className={'big' + (wide ? ' wide' : '')}>
          <button className="zoom" aria-label={t.zoom} aria-pressed={wide} onClick={() => setWide(!wide)}><img key={now.url} src={small(now.url, 2000)} alt={now.caption} /></button>
          {now.caption && <p dir="auto">{now.caption}</p>}
          <div className="acts">
            {children}
            {items.length > 1 && <><button className="btn" onClick={() => go(-1)}>{t.prev}</button><button className="btn" onClick={() => go(1)}>{t.next}</button></>}
            <button className="btn red" onClick={() => box.current.close()}>{t.close}</button>
          </div>
        </div>
      )}
    </dialog>
  );
}

/* كل صورة تاخذ عرضها حسب أبعادها، بدون قص ولا تمديد */
function Shots({ t, shots, title }) {
  const [i, setI] = useState(-1);
  const items = shots.map((s) => ({ url: s.url, caption: title }));
  const measure = (img) => img?.naturalWidth && img.parentElement.style.setProperty('--r', (img.naturalWidth / img.naturalHeight).toFixed(4));
  return (
    <>
      <div className="shots">
        {shots.map((s, n) => (
          <button key={s.url} aria-label={`${title} ${n + 1}`} onClick={() => setI(n)}>
            <img ref={measure} src={small(s.url, 1600)} alt="" onLoad={(e) => measure(e.currentTarget)} />
          </button>
        ))}
      </div>
      <Viewer t={t} label={title} items={items} i={i} setI={setI} />
    </>
  );
}

export function Work({ t, say, projects, failed, retry, liked, onLike }) {
  const [open, setOpen] = useState(-1);
  const pile = useRef(null);
  useEffect(() => {
    const el = open >= 0 && pile.current?.children[open];
    if (el && el.getBoundingClientRect().top < 64) el.scrollIntoView({ block: 'start' });
  }, [open]);
  return (
    <section className="work" id="work">
      <div className="wrap">
        <h2>{t.workTitle}</h2>
        {!projects && (failed
          ? <p className="lead">{t.failed} <button className="btn" onClick={retry}>{t.retry}</button></p>
          : <p className="lead" role="status">{t.waking}</p>)}
        {projects?.length > 0 && <p className="lead">{t.openHint}</p>}
        {projects?.length === 0 && <p className="lead">{t.noWork}</p>}
        <div className="folders" ref={pile}>
          {projects?.map((p, i) => {
            const on = open === i;
            const shots = [p.cover, ...(p.images || [])].filter(Boolean);
            return (
              <article key={p._id} className={'folder c-' + p.color + (on ? ' on' : '')} style={{ '--i': i % 4 }}>
                <h3><button aria-expanded={on} aria-controls={'f-' + p._id} onClick={() => setOpen(on ? -1 : i)}>{say(p.title)}</button></h3>
                <div className="inside" id={'f-' + p._id} onClick={on ? undefined : () => setOpen(i)}>
                  {on && <div className="page">
                  <div className="sum"><p>{say(p.summary)}</p>{p.year && <span className="year">{p.year}</span>}<Like t={t} name={say(p.title)} item={p} liked={liked} onLike={onLike} /></div>
                    <div className="open">
                      <div>
                        <p className="body">{say(p.body)}</p>
                        {p.tools?.length > 0 && <ul className="tools">{p.tools.map((x) => <li key={x} dir="auto">{x}</li>)}</ul>}
                        {(p.demo || p.repo) && (
                          <p className="acts">
                            {p.demo && <a className="btn red" href={p.demo} target="_blank" rel="noreferrer">{t.visit}</a>}
                            {p.repo && <a className="btn" href={p.repo} target="_blank" rel="noreferrer">{t.code}</a>}
                          </p>
                        )}
                      </div>
                      {shots.length > 0 && <Shots t={t} shots={shots} title={say(p.title)} />}
                    </div>
                  </div>}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function Pictures({ t, say, pictures, liked, onLike }) {
  const [i, setI] = useState(-1);
  const now = pictures[i];
  return (
    <section className="pictures" id="pictures">
      <div className="wrap">
        <h2>{t.picTitle}</h2>
        <ul className="wall">
          {pictures.map((p, n) => (
            <li key={p._id}>
              <button className="polaroid" onClick={() => setI(n)}>
                <i className={'tape t' + (n % 4)} /><img src={small(p.image.url, 600)} alt={say(p.caption)} loading="lazy" /><span dir="auto">{say(p.caption)}</span>
              </button>
              <Like t={t} name={say(p.caption)} item={p} liked={liked} onLike={onLike} />
            </li>
          ))}
        </ul>
      </div>
      <Viewer t={t} label={t.picTitle} items={pictures.map((p) => ({ url: p.image.url, caption: say(p.caption) }))} i={i} setI={setI}>
        {now && <Like t={t} name={say(now.caption)} item={now} liked={liked} onLike={onLike} />}
      </Viewer>
    </section>
  );
}

const weight = (b) => (b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1000)) + ' KB');

export function TakeOne({ t, say, items }) {
  const [pulled, setPulled] = useState('');
  const [note, setNote] = useState('');
  const pull = (d) => {
    setPulled(d._id);
    setTimeout(() => setPulled(''), 900);
    const href = downloadUrl(d._id);
    if (href) location.assign(href);
    else setNote(t.sample);
  };
  return (
    <section className="take" id="take">
      <div className="wrap flyer">
        <i className="tape a" /><i className="tape b" />
        <h2>{t.takeTitle}</h2>
        <p className="lead" role="status">{note || t.takeText}</p>
        <ul>
          {items.map((d) => (
            <li key={d._id}>
              <button className={pulled === d._id ? 'pulled' : ''} onClick={() => pull(d)}>
                <strong>{say(d.title)}</strong>
                <span>{say(d.note)}</span>
                <small dir="ltr">{(d.file.name.split('.').pop() || '').toUpperCase()} {weight(d.file.bytes)}</small>
                {d.count > 0 && <small>{t.taken(d.count)}</small>}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Contact({ t, me }) {
  const [state, setState] = useState('write');
  const [error, setError] = useState('');
  async function send(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setState('busy');
    setError('');
    try {
      await call('POST', '/messages', body);
      setState('sent');
    } catch (err) {
      setError(err.status === 429 ? t.errMany : err.status === 400 ? t.errFill : t.errNet);
      setState('write');
    }
  }
  return (
    <section className="contact" id="contact">
      <div className="wrap">
        <h2>{t.conTitle}</h2>
        <div className="postcard">
          {state === 'sent' ? (
            <div className="sent" role="status"><p>{t.sent}</p><button className="btn" onClick={() => setState('write')}>{t.more}</button></div>
          ) : (
            <form onSubmit={send}>
              <label>{t.msg}<textarea name="text" id="c-text" rows="6" required maxLength="4000" /></label>
              <div className="two">
                <label>{t.name}<input name="name" id="c-name" required maxLength="80" autoComplete="name" /></label>
                <label>{t.email}<input name="email" id="c-email" type="email" required maxLength="160" autoComplete="email" dir="ltr" /></label>
              </div>
              <input className="trap" name="website" tabIndex="-1" autoComplete="off" aria-hidden="true" />
              {error && <p className="err" role="alert">{error}</p>}
              <button className="btn red" disabled={state === 'busy'}>{state === 'busy' ? t.sending : t.send}</button>
            </form>
          )}
          <div className="address">
            <svg className="stamp" viewBox="0 0 100 120" aria-hidden="true">
              <rect width="100" height="120" fill="#fff" stroke="#FAFCFD" strokeWidth="8" strokeDasharray="0 11" strokeLinecap="round" />
              <rect x="10" y="10" width="80" height="100" fill="#98C1E9" />
              <path d="M50 66V110M50 96Q34 94 30 82Q46 82 50 96" stroke="#2F6B4C" strokeWidth="4" fill="#2F6B4C" />
              {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={50 + 15 * Math.sin(i * 1.2566)} cy={50 - 15 * Math.cos(i * 1.2566)} r="11" fill="#C62A29" />)}
              <circle cx="50" cy="50" r="9" fill="#FED57D" />
            </svg>
            {(me.email || me.links?.length > 0) && (
              <div className="find">
                <p>{t.find}</p>
                <ul>
                  {me.email && <li><a href={'mailto:' + me.email} dir="ltr">{me.email}</a></li>}
                  {me.links?.map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="noreferrer" dir="auto">{l.label}</a></li>)}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
