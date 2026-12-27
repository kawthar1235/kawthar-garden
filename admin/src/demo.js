/* وضع التجربة: يشتغل لحاله إذا ما حطيتي VITE_API_URL. كل شيء ينحفظ في متصفحك فقط. */
import { randomStrokes } from './flower.jsx';
import { SETTINGS, PROJECTS, withKinds } from './seed.js';

const KEY = 'kawthar-garden-demo';
const seeded = (a) => () => ((a = (a * 16807) % 2147483647) - 1) / 2147483646;
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const ago = (days) => new Date(Date.now() - days * 86400000).toISOString();
const svg = (inner) => ({
  url: 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">${inner}</svg>`),
  name: 'sample.svg', bytes: 900, type: 'image', publicId: '',
});

function start() {
  const names = ['Noor', 'سارة', 'Lama', '', 'ريم', 'Dana', '', 'Huda', 'جود', 'Mai', '', 'Layan', 'غلا', 'Amal', '', 'Yara'];
  const art = [
    '<rect width="400" height="400" fill="#F0A351"/><circle cx="200" cy="230" r="110" fill="#C62A29"/><path d="M200 130C190 80 220 50 250 40" stroke="#5BA881" stroke-width="16" fill="none"/>',
    '<rect width="400" height="400" fill="#98C1E9"/><path d="M0 290Q100 220 200 290T400 290V400H0Z" fill="#5BA881"/><circle cx="290" cy="110" r="50" fill="#FED57D"/>',
    '<rect width="400" height="400" fill="#FCEDED"/><path d="M90 130H270V250Q270 330 180 330T90 250Z" fill="#9CA362"/><path d="M270 160Q350 160 340 215T262 265" fill="none" stroke="#9CA362" stroke-width="22"/>',
    '<rect width="400" height="400" fill="#E6E3F7"/><rect x="110" y="70" width="180" height="270" rx="26" fill="#C62A29"/><rect x="128" y="100" width="144" height="200" rx="6" fill="#FED57D"/><circle cx="200" cy="200" r="36" fill="#F0A351"/>',
    '<rect width="400" height="400" fill="#FED57D"/><path d="M80 320L200 80L320 320Z" fill="#98C1E9"/><path d="M160 160L200 80L240 160L200 185Z" fill="#fff"/>',
  ];
  return {
    settings: SETTINGS,
    projects: PROJECTS.map((p, i) => ({ _id: 'p' + i, ...p, cover: null, images: [], hidden: false })),
    pictures: art.map((a, i) => ({ _id: 'i' + i, image: svg(a), caption: { en: 'Your picture here', ar: 'هنا صورتك' } })),
    downloads: [
      { _id: 'd0', title: { en: 'My CV', ar: 'سيرتي الذاتية' }, note: { en: 'Sample, no file yet', ar: 'عينة، بدون ملف' }, file: { name: 'cv.pdf', bytes: 182000 }, count: 12 },
      { _id: 'd1', title: { en: 'Phone wallpaper', ar: 'خلفية جوال' }, note: { en: 'Sample, no file yet', ar: 'عينة، بدون ملف' }, file: { name: 'wallpaper.png', bytes: 940000 }, count: 31 },
      { _id: 'd2', title: { en: 'Icon pack', ar: 'حزمة أيقونات' }, note: { en: 'Sample, no file yet', ar: 'عينة، بدون ملف' }, file: { name: 'icons.zip', bytes: 2600000 }, count: 8 },
    ],
    flowers: names.map((name, i) => ({ _id: 'f' + i, name, n: i, strokes: randomStrokes(seeded(i * 97 + 13)), at: ago(16 - i) })).reverse(),
    messages: [{ _id: 'm0', name: 'Sample visitor', email: 'visitor@example.com', text: 'رسالة تجريبية: كذا بتوصلك رسائل الزوار.', read: false, at: ago(0.2) }],
    visits: 0,
  };
}

let mem;
const read = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || mem || start(); } catch { return mem || start(); }
};
/* بيانات محفوظة من نسخة أقدم: نضيف لها البرامج مرة وحدة */
const load = () => {
  const db = read();
  if (!db.v && !db.settings.apps?.length) delete db.settings.apps;
  db.v = 2;
  db.settings = withKinds(db.settings);
  return db;
};
const save = (db) => {
  mem = db;
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* المساحة ممتلئة: يبقى في الذاكرة */ }
};

function stats(db) {
  const r = seeded(77);
  const last30 = Array.from({ length: 30 }, (_, i) => {
    const visitors = Math.round(4 + r() * 14 + i * 0.4) + (i === 29 ? db.visits : 0);
    return { day: ago(29 - i).slice(0, 10), visitors, views: Math.round(visitors * 1.7) };
  });
  const sum = (k) => last30.reduce((n, d) => n + d[k], 0);
  return { visitors: sum('visitors'), views: sum('views'), flowers: db.flowers.length, last30 };
}

export async function demo(method, path, body = {}) {
  await new Promise((r) => setTimeout(r, 150));
  const db = load();
  const [, a, b, c] = path.split('/');
  if (path === '/public') return { ...db, projects: db.projects.filter((p) => !p.hidden) };
  if (path === '/login') return { token: 'demo' };
  if (path === '/admin/all') return { ...db, stats: stats(db) };
  if (path === '/visit') { db.visits++; save(db); return { ok: true }; }
  if (path === '/like') {
    const x = db[body.kind].find((i) => i._id === body.id);
    x.likes = Math.max(0, (x.likes || 0) + (body.on ? 1 : -1)); save(db); return { likes: x.likes };
  }
  if (path === '/flowers') {
    const f = { _id: uid(), strokes: body.strokes, name: (body.name || '').slice(0, 24), n: (db.flowers[0]?.n ?? -1) + 1, at: new Date().toISOString() };
    db.flowers.unshift(f); save(db); return f;
  }
  if (path === '/messages') { db.messages.unshift({ _id: uid(), ...body, read: false, at: new Date().toISOString() }); save(db); return { ok: true }; }
  if (a !== 'admin') return { ok: true };
  let out = { ok: true };
  if (b === 'settings') out = db.settings = body;
  else if (b === 'order') db[c].sort((x, y) => body.ids.indexOf(x._id) - body.ids.indexOf(y._id));
  else if (method === 'POST') db[b].unshift((out = { _id: uid(), ...(b === 'downloads' && { count: 0 }), ...body }));
  else if (method === 'PUT') db[b] = db[b].map((x) => (x._id === c ? (out = { ...x, ...body }) : x));
  else if (method === 'DELETE') db[b] = db[b].filter((x) => x._id !== c);
  save(db);
  return out;
}
