import { useCallback, useEffect, useState } from 'react';
import { call, hasToken, isDemo, setToken, SITE } from './api.js';
import { Overview, Projects, Pictures, Downloads, Flowers, Messages, Profile } from './pages.jsx';

const PAGES = [
  ['home', 'الزوار', Overview], ['projects', 'المشاريع', Projects], ['pictures', 'الصور', Pictures],
  ['files', 'التحميلات', Downloads], ['flowers', 'الورود', Flowers], ['messages', 'الرسائل', Messages], ['profile', 'بياناتي', Profile],
];

function Login({ onIn, note }) {
  const [error, setError] = useState(note);
  const [busy, setBusy] = useState(false);
  async function go(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError('');
    try {
      setToken((await call('POST', '/login', body)).token);
      onIn();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <main className="login">
      <form onSubmit={go}>
        <h1>أهلًا كوثر</h1>
        {isDemo && <p>هذي معاينة: اكتبي أي شيء وادخلي.</p>}
        <label>اسم المستخدم<input name="user" id="user" autoComplete="username" required dir="ltr" /></label>
        <label>كلمة المرور<input name="password" id="password" type="password" autoComplete="current-password" required={!isDemo} dir="ltr" /></label>
        {error && <p className="err" role="alert">{error}</p>}
        <button className="btn red" disabled={busy}>{busy ? 'جاري الدخول…' : 'دخول'}</button>
      </form>
    </main>
  );
}

export default function App() {
  const [inside, setInside] = useState(hasToken);
  const [page, setPage] = useState(() => (PAGES.some(([k]) => '#' + k === location.hash) ? location.hash.slice(1) : 'home'));
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const leave = useCallback((note = '') => { setToken(''); setData(null); setError(note); setInside(false); }, []);
  const load = useCallback(async () => {
    try {
      setData(await call('GET', '/admin/all'));
      setError('');
    } catch (e) {
      e.status === 401 ? leave(e.message) : setError(e.message);
    }
  }, [leave]);
  useEffect(() => { if (inside) load(); }, [inside, load]);
  useEffect(() => {
    const f = () => PAGES.some(([k]) => '#' + k === location.hash) && setPage(location.hash.slice(1));
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), toast.bad ? 7000 : 2600);
    return () => clearTimeout(id);
  }, [toast]);

  /* كل عملية حفظ أو حذف تمر من هنا: تنفّذ، تحدّث البيانات، وتقول لك وش صار */
  const act = useCallback(async (work, done) => {
    try {
      await work();
      await load();
      if (done) setToast({ text: done });
      return true;
    } catch (e) {
      if (e.status === 401) leave(e.message);
      else setToast({ text: e.message, bad: true });
      return false;
    }
  }, [load, leave]);

  if (!inside) return <Login onIn={() => { setError(''); setInside(true); }} note={error} />;
  const Page = PAGES.find(([k]) => k === page)[2];
  const unread = data?.messages.filter((m) => !m.read).length;
  return (
    <div className="shell">
      <header>
        <nav aria-label="أقسام الأدمن">
          {PAGES.map(([k, name]) => (
            <a key={k} href={'#' + k} className={'tab ' + k} aria-current={page === k ? 'page' : undefined}>
              {name}{k === 'messages' && unread > 0 && <b>{unread}</b>}
            </a>
          ))}
        </nav>
        <p className="side">
          {SITE && <a href={SITE + '#me'} target={isDemo ? undefined : '_blank'} rel="noreferrer">افتحي موقعك</a>}
          <button onClick={() => leave()}>خروج</button>
        </p>
      </header>
      <main>
        {isDemo && <p className="demo">معاينة: أي شيء تضيفينه يبقى في متصفحك، وأرقام الزوار عينة.</p>}
        {data ? <Page data={data} act={act} toast={setToast} /> : error
          ? <p className="err" role="alert">{error} <button className="btn" onClick={load}>حاولي مرة ثانية</button></p>
          : <p role="status">نجيب بياناتك. إذا السيرفر نايم ممكن تاخذ دقيقة.</p>}
      </main>
      {toast && <p className={'toast' + (toast.bad ? ' bad' : '')} role="status">{toast.text}</p>}
    </div>
  );
}
