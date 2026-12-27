import { useState } from 'react';
import { call } from './api.js';
import { Flower } from './flower.jsx';
import { Both, Delete, Drop, Move, say, small, weight, when } from './parts.jsx';

const n = (v) => v.toLocaleString('en');

export function Overview({ data }) {
  const { stats } = data;
  const [at, setAt] = useState(29);
  const max = Math.max(4, ...stats.last30.map((d) => d.visitors));
  const day = stats.last30[at];
  const name = (d) => new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'));
  const week = stats.last30.slice(-7).reduce((s, d) => s + d.visitors, 0);
  return (
    <>
      <div className="figures">
        <p className="huge"><strong>{n(stats.visitors)}</strong>زائر من بداية الموقع</p>
        <dl>
          <div><dt>اليوم</dt><dd>{n(stats.last30[29].visitors)}</dd></div>
          <div><dt>زيارات آخر 7 أيام</dt><dd>{n(week)}</dd></div>
          <div><dt>مرات فتح الموقع</dt><dd>{n(stats.views)}</dd></div>
          <div><dt>الورود المزروعة</dt><dd>{n(stats.flowers)}</dd></div>
        </dl>
      </div>
      <section className="card">
        <h2>الزوار في آخر 30 يوم</h2>
        <p role="status">{at === 29 ? 'اليوم' : name(day.day)}: <b>{n(day.visitors)}</b> زائر، وفتحوا الموقع <b>{n(day.views)}</b> مرة</p>
        <div className="bars" onPointerLeave={() => setAt(29)}>
          {stats.last30.map((d, i) => (
            <button key={d.day} className={i === at ? 'on' : ''} aria-label={`${name(d.day)}: ${d.visitors} زائر`} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onClick={() => setAt(i)}>
              <i style={{ height: `${(d.visitors / max) * 100}%` }} />
            </button>
          ))}
        </div>
        <p className="ends"><span>{name(stats.last30[0].day)}</span><span>اليوم</span></p>
      </section>
      <p className="tip">الجهاز اللي تفتحين منه موقعك عن طريق زر «افتحي موقعك» ما ينحسب من الزوار.</p>
    </>
  );
}

const COLORS = [['ballet', 'وردي'], ['butter', 'أصفر زبدي'], ['attic', 'سماوي'], ['matcha', 'ماتشا'], ['apricot', 'مشمشي'], ['wisteria', 'بنفسجي فاتح'], ['clover', 'أخضر'], ['cherry', 'كرزي']];
const NEW = { title: {}, summary: {}, body: {}, cover: null, images: [], tools: [], year: '', demo: '', repo: '', color: 'ballet', hidden: false };

function ProjectForm({ start, act, toast, close }) {
  const [p, setP] = useState({ ...NEW, ...start, tools: (start.tools || []).join('، ') });
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setP((o) => ({ ...o, [k]: v }));
  const typed = (k) => (e) => set(k)(e.target.value);
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    const body = { ...p, tools: p.tools.split(/[,،]/).map((x) => x.trim()).filter(Boolean) };
    const ok = await act(() => (start._id ? call('PUT', '/admin/projects/' + start._id, body) : call('POST', '/admin/projects', body)), 'انحفظ المشروع');
    ok ? close() : setBusy(false);
  }
  return (
    <form className="card" onSubmit={save}>
      <h2>{start._id ? 'تعديل المشروع' : 'مشروع جديد'}</h2>
      <Both id="p-title" label="اسم المشروع" value={p.title} onChange={set('title')} />
      <Both id="p-sum" label="وصف في سطر" value={p.summary} onChange={set('summary')} />
      <Both id="p-body" label="التفاصيل" long={5} value={p.body} onChange={set('body')} />
      <fieldset>
        <legend>صورة الغلاف</legend>
        {p.cover && <div className="thumbs"><figure><img src={small(p.cover.url, 400)} alt="" /><button type="button" className="mini" onClick={() => set('cover')(null)}>إزالة</button></figure></div>}
        <Drop label={p.cover ? 'اسحبي صورة بدلها هنا، أو اضغطي للاختيار' : 'اسحبي صورة هنا، أو اضغطي للاختيار'} accept="image/*" toast={toast} onBusy={setBusy} onDone={set('cover')} />
      </fieldset>
      <fieldset>
        <legend>صور المشروع</legend>
        {p.images.length > 0 && <div className="thumbs">{p.images.map((im, i) => <figure key={im.url}><img src={small(im.url, 400)} alt="" /><button type="button" className="mini" onClick={() => set('images')(p.images.filter((_, j) => j !== i))}>إزالة</button></figure>)}</div>}
        <Drop multiple label="اسحبي الصور هنا، أو اضغطي للاختيار" accept="image/*" toast={toast} onBusy={setBusy} onDone={(a) => setP((o) => ({ ...o, images: [...o.images, ...a].slice(0, 20) }))} />
      </fieldset>
      <div className="row">
        <label>الأدوات (بينها فاصلة)<input id="p-tools" value={p.tools} onChange={typed('tools')} /></label>
        <label>السنة<input id="p-year" value={p.year} onChange={typed('year')} dir="ltr" /></label>
      </div>
      <div className="row">
        <label>رابط الموقع<input id="p-demo" type="url" value={p.demo} onChange={typed('demo')} dir="ltr" placeholder="https://" /></label>
        <label>رابط الكود<input id="p-repo" type="url" value={p.repo} onChange={typed('repo')} dir="ltr" placeholder="https://" /></label>
      </div>
      <fieldset>
        <legend>لون الملف</legend>
        <div className="colors">{COLORS.map(([c, label]) => <button type="button" key={c} className={'c-' + c} aria-pressed={p.color === c} onClick={() => set('color')(c)}>{label}</button>)}</div>
      </fieldset>
      <label className="check"><input id="p-hidden" type="checkbox" checked={p.hidden} onChange={(e) => set('hidden')(e.target.checked)} />مسودة: لا يظهر للزوار</label>
      <p className="acts"><button className="btn red" disabled={busy}>حفظ المشروع</button><button type="button" className="btn" onClick={close}>إلغاء</button></p>
    </form>
  );
}

export function Projects({ data, act, toast }) {
  const [edit, setEdit] = useState(null);
  if (edit) return <ProjectForm start={edit} act={act} toast={toast} close={() => setEdit(null)} />;
  return (
    <>
      <div className="top"><h1>المشاريع</h1><button className="btn red" onClick={() => setEdit({})}>مشروع جديد</button></div>
      {!data.projects.length && <p>ما عندك مشاريع إلى الآن. ابدئي بزر «مشروع جديد».</p>}
      <ul className="rows">
        {data.projects.map((p, i) => (
          <li key={p._id} className={'c-' + p.color}>
            {p.cover ? <img src={small(p.cover.url, 200)} alt="" /> : <i className="swatch" />}
            <div><strong>{say(p.title)}{p.hidden && <em>مسودة</em>}</strong><p>{say(p.summary)}</p><p>{n(p.likes || 0)} إعجاب</p></div>
            <p className="tools">
              <button className="mini" onClick={() => setEdit(p)}>تعديل</button>
              <Move items={data.projects} i={i} kind="projects" act={act} call={call} />
              <Delete onYes={() => act(() => call('DELETE', '/admin/projects/' + p._id), 'انحذف المشروع')} />
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

function Caption({ pic, act }) {
  const [c, setC] = useState(pic.caption);
  const dirty = (c.ar || '') !== (pic.caption.ar || '') || (c.en || '') !== (pic.caption.en || '');
  return (
    <>
      <input id={'ar-' + pic._id} aria-label="التعليق بالعربي" placeholder="تعليق بالعربي" value={c.ar || ''} onChange={(e) => setC({ ...c, ar: e.target.value })} />
      <input id={'en-' + pic._id} aria-label="English caption" placeholder="English caption" dir="ltr" value={c.en || ''} onChange={(e) => setC({ ...c, en: e.target.value })} />
      {dirty && <button className="btn" onClick={() => act(() => call('PUT', '/admin/pictures/' + pic._id, { ...pic, caption: c }), 'انحفظ التعليق')}>حفظ التعليق</button>}
    </>
  );
}

export function Pictures({ data, act, toast }) {
  return (
    <>
      <div className="top"><h1>الصور</h1></div>
      <Drop multiple label="اسحبي صورك وتصاميمك هنا، أو اضغطي للاختيار (إلى 20 صورة مرة وحدة)" accept="image/*" toast={toast}
        onDone={(a) => act(async () => { for (const image of a) await call('POST', '/admin/pictures', { image, caption: { ar: '', en: '' } }); }, 'انضافت الصور')} />
      <ul className="pics">
        {data.pictures.map((p, i) => (
          <li key={p._id}>
            <img src={small(p.image.url, 500)} alt={say(p.caption)} loading="lazy" />
            <p>{n(p.likes || 0)} إعجاب</p>
            <Caption pic={p} act={act} />
            <p className="tools"><Move items={data.pictures} i={i} kind="pictures" act={act} call={call} /><Delete onYes={() => act(() => call('DELETE', '/admin/pictures/' + p._id), 'انحذفت الصورة')} /></p>
          </li>
        ))}
      </ul>
    </>
  );
}

function FileForm({ start, act, toast, close }) {
  const [d, setD] = useState({ title: {}, note: {}, file: null, ...start });
  const [busy, setBusy] = useState(false);
  async function save(e) {
    e.preventDefault();
    if (!d.file) return toast({ text: 'ارفعي الملف أول.', bad: true });
    setBusy(true);
    const ok = await act(() => (start._id ? call('PUT', '/admin/downloads/' + start._id, d) : call('POST', '/admin/downloads', d)), 'انحفظ الملف');
    ok ? close() : setBusy(false);
  }
  return (
    <form className="card" onSubmit={save}>
      <h2>{start._id ? 'تعديل الملف' : 'ملف جديد'}</h2>
      <fieldset>
        <legend>الملف</legend>
        {d.file && <p><b dir="ltr">{d.file.name}</b> <span dir="ltr">{weight(d.file.bytes)}</span></p>}
        <Drop label={d.file ? 'اسحبي ملف بدله هنا، أو اضغطي للاختيار' : 'اسحبي الملف هنا، أو اضغطي للاختيار'} toast={toast} onBusy={setBusy} onDone={(file) => setD((o) => ({ ...o, file }))} />
      </fieldset>
      <Both id="d-title" label="الاسم اللي يشوفه الناس" value={d.title} onChange={(title) => setD({ ...d, title })} />
      <Both id="d-note" label="وصف قصير" value={d.note} onChange={(note) => setD({ ...d, note })} />
      <p className="acts"><button className="btn red" disabled={busy}>حفظ الملف</button><button type="button" className="btn" onClick={close}>إلغاء</button></p>
    </form>
  );
}

export function Downloads({ data, act, toast }) {
  const [edit, setEdit] = useState(null);
  if (edit) return <FileForm start={edit} act={act} toast={toast} close={() => setEdit(null)} />;
  return (
    <>
      <div className="top"><h1>التحميلات</h1><button className="btn red" onClick={() => setEdit({})}>ملف جديد</button></div>
      {!data.downloads.length && <p>ما فيه ملفات، فالقسم مخفي من الموقع. أضيفي ملف ويظهر.</p>}
      <ul className="rows">
        {data.downloads.map((d, i) => (
          <li key={d._id}>
            <b className="ext" dir="ltr">{d.file.name.split('.').pop()}</b>
            <div><strong>{say(d.title)}</strong><p>{say(d.note)}</p><p>انحمل {n(d.count || 0)} مرة، <span dir="ltr">{weight(d.file.bytes)}</span></p></div>
            <p className="tools">
              <button className="mini" onClick={() => setEdit(d)}>تعديل</button>
              <Move items={data.downloads} i={i} kind="downloads" act={act} call={call} />
              <Delete onYes={() => act(() => call('DELETE', '/admin/downloads/' + d._id), 'انحذف الملف')} />
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Flowers({ data, act }) {
  return (
    <>
      <div className="top"><h1>الورود</h1><p>عددها {n(data.stats.flowers)}. تظهر في الموقع مباشرة، واللي ما تعجبك احذفيها من هنا.</p></div>
      <ul className="bed">
        {data.flowers.map((f) => (
          <li key={f._id}>
            <Flower flower={f} label={'وردة من ' + (f.name || 'زائر')} />
            <strong dir="auto">{f.name || 'بدون اسم'}</strong><small>{when(f.at)}</small>
            <Delete onYes={() => act(() => call('DELETE', '/admin/flowers/' + f._id), 'انحذفت الوردة')} />
          </li>
        ))}
      </ul>
    </>
  );
}

export function Messages({ data, act }) {
  return (
    <>
      <div className="top"><h1>الرسائل</h1></div>
      {!data.messages.length && <p>ما وصلتك رسائل إلى الآن.</p>}
      <ul className="letters">
        {data.messages.map((m) => (
          <li key={m._id} className={m.read ? '' : 'new'}>
            <p><strong dir="auto">{m.name}</strong> <a href={'mailto:' + m.email} dir="ltr">{m.email}</a> <small>{when(m.at)}</small></p>
            <p className="text" dir="auto">{m.text}</p>
            <p className="tools">
              <a className="mini" href={`mailto:${m.email}`}>ردّي بالإيميل</a>
              <button className="mini" onClick={() => act(() => call('PUT', '/admin/messages/' + m._id, { ...m, read: !m.read }))}>{m.read ? 'خلّيها جديدة' : 'قريتها'}</button>
              <Delete onYes={() => act(() => call('DELETE', '/admin/messages/' + m._id), 'انحذفت الرسالة')} />
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Profile({ data, act, toast }) {
  const [s, setS] = useState({ ...data.settings, skills: (data.settings.skills || []).join('، '), links: data.settings.links || [], apps: data.settings.apps || [] });
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setS((o) => ({ ...o, [k]: v }));
  const link = (i, k, v) => set('links')(s.links.map((l, j) => (j === i ? { ...l, [k]: v } : l)));
  const app = (i, part) => setS((o) => ({ ...o, apps: o.apps.map((a, j) => (j === i ? { ...a, ...part } : a)) }));
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    const { _id, ...rest } = s;
    await act(() => call('PUT', '/admin/settings', { ...rest, skills: s.skills.split(/[,،]/).map((x) => x.trim()).filter(Boolean), links: s.links.filter((l) => l.url), apps: s.apps.filter((a) => a.name.trim()) }), 'انحفظت بياناتك');
    setBusy(false);
  }
  return (
    <form className="card" onSubmit={save}>
      <h2>بياناتي</h2>
      <Both id="s-name" label="الاسم الكبير" value={s.name} onChange={set('name')} />
      <Both id="s-line" label="الجملة اللي تحته" value={s.line} onChange={set('line')} />
      <Both id="s-about" label="نبذة عني" long={5} value={s.about} onChange={set('about')} />
      <label>المهارات (بينها فاصلة)<input id="s-skills" value={s.skills} onChange={(e) => set('skills')(e.target.value)} /></label>
      <fieldset>
        <legend>البرامج اللي أستخدمها</legend>
        <p>ارفعي أيقونة كل برنامج (PNG أو SVG بخلفية شفافة أحلى). اللي بدون أيقونة يظهر اسمه على ستيكر ملون.</p>
        {s.apps.map((a, i) => (
          <div className="app" key={i}>
            {a.icon ? <img src={small(a.icon.url, 160)} alt="" /> : <i className="swatch" />}
            <input id={'a-name-' + i} aria-label="اسم البرنامج" placeholder="Photoshop" value={a.name} onChange={(e) => app(i, { name: e.target.value })} />
            <Drop label={a.icon ? 'بدّلي الأيقونة' : 'ارفعي الأيقونة'} accept="image/*" toast={toast} onBusy={setBusy} onDone={(icon) => app(i, { icon })} />
            <button type="button" className="mini" onClick={() => set('apps')(s.apps.filter((_, j) => j !== i))}>إزالة</button>
          </div>
        ))}
        {s.apps.length < 24 && <button type="button" className="mini" onClick={() => set('apps')([...s.apps, { name: '', icon: null }])}>أضيفي برنامج</button>}
      </fieldset>
      <fieldset>
        <legend>صورتي (اختياري)</legend>
        {s.photo && <div className="thumbs"><figure><img src={small(s.photo.url, 400)} alt="" /><button type="button" className="mini" onClick={() => set('photo')(null)}>إزالة</button></figure></div>}
        <Drop label="اسحبي صورة هنا، أو اضغطي للاختيار" accept="image/*" toast={toast} onBusy={setBusy} onDone={set('photo')} />
      </fieldset>
      <label>الإيميل اللي يظهر للزوار (اختياري)<input id="s-email" type="email" dir="ltr" value={s.email || ''} onChange={(e) => set('email')(e.target.value)} /></label>
      <fieldset>
        <legend>روابطي</legend>
        {s.links.map((l, i) => (
          <div className="link" key={i}>
            <input id={'l-name-' + i} aria-label="اسم الرابط" placeholder="LinkedIn" value={l.label} onChange={(e) => link(i, 'label', e.target.value)} />
            <input id={'l-url-' + i} aria-label="الرابط" type="url" dir="ltr" placeholder="https://" value={l.url} onChange={(e) => link(i, 'url', e.target.value)} />
            <button type="button" className="mini" onClick={() => set('links')(s.links.filter((_, j) => j !== i))}>إزالة</button>
          </div>
        ))}
        {s.links.length < 10 && <button type="button" className="mini" onClick={() => set('links')([...s.links, { label: '', url: '' }])}>أضيفي رابط</button>}
      </fieldset>
      <p className="acts"><button className="btn red" disabled={busy}>حفظ بياناتي</button></p>
    </form>
  );
}
