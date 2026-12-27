import express from 'express';
import crypto from 'node:crypto';
import { SETTINGS, PROJECTS } from './seed.js';

const COLORS = ['ballet', 'butter', 'attic', 'matcha', 'apricot', 'wisteria', 'clover', 'cherry'];
const LIKEABLE = ['projects', 'pictures'];
const EDITABLE = ['projects', 'pictures', 'downloads'];

/* ---------- تنظيف كل شيء يجي من برّا ---------- */
const str = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const both = (v, max) => ({ en: str(v?.en, max), ar: str(v?.ar, max) });
const url = (v) => {
  try {
    const u = new URL(str(v, 1000));
    return ['http:', 'https:'].includes(u.protocol) ? u.href : '';
  } catch {
    return '';
  }
};
const list = (v, max, fn) => (Array.isArray(v) ? v.slice(0, max).map(fn).filter(Boolean) : []);
const asset = (v) => {
  const href = url(v?.url);
  if (!href) return null;
  return {
    url: href,
    publicId: str(v.publicId, 300),
    type: ['image', 'video', 'raw'].includes(v.type) ? v.type : 'image',
    name: str(v.name, 200),
    bytes: Number(v.bytes) || 0,
  };
};
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const today = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(d);

const clean = {
  projects: (b) => ({
    title: both(b.title, 120),
    summary: both(b.summary, 300),
    body: both(b.body, 6000),
    cover: asset(b.cover),
    images: list(b.images, 20, asset),
    tools: list(b.tools, 20, (t) => str(t, 40)),
    year: str(b.year, 20),
    demo: url(b.demo),
    repo: url(b.repo),
    color: COLORS.includes(b.color) ? b.color : 'ballet',
    hidden: b.hidden === true,
  }),
  pictures: (b) => ({ image: asset(b.image), caption: both(b.caption, 120) }),
  downloads: (b) => ({ title: both(b.title, 120), note: both(b.note, 200), file: asset(b.file) }),
  settings: (b) => ({
    name: both(b.name, 40),
    line: both(b.line, 200),
    about: both(b.about, 1500),
    skills: list(b.skills, 30, (t) => str(t, 40)),
    apps: list(b.apps, 24, (a) => (str(a?.name, 40) ? { name: str(a.name, 40), icon: asset(a.icon) } : null)),
    photo: asset(b.photo),
    email: isEmail(str(b.email)) ? str(b.email) : '',
    links: list(b.links, 10, (l) => (url(l?.url) ? { label: str(l.label, 40) || url(l.url), url: url(l.url) } : null)),
  }),
};

const invalid = {
  projects: (d) => (!d.title.en && !d.title.ar ? 'اكتبي اسم المشروع' : ''),
  pictures: (d) => (!d.image ? 'الصورة ما انرفعت' : ''),
  downloads: (d) => (!d.file ? 'ارفعي الملف أول' : !d.title.en && !d.title.ar ? 'اكتبي اسم الملف' : ''),
};

export function cleanStrokes(v) {
  let points = 0;
  const strokes = list(v, 80, (s) => {
    if (!Array.isArray(s?.p)) return null;
    const p = s.p.slice(0, 800).map((n) => Math.round(Math.min(200, Math.max(0, Number(n) || 0))));
    if (p.length % 2) p.pop();
    if (p.length < 2) return null;
    points += p.length;
    return { c: Math.min(7, Math.max(0, Math.trunc(Number(s.c)) || 0)), w: Math.min(40, Math.max(2, Number(s.w) || 8)), p };
  });
  return points > 12000 ? [] : strokes;
}

/* ---------- توكن الدخول ---------- */
const same = (a, b) => {
  const h = (x) => crypto.createHash('sha256').update(String(x)).digest();
  return crypto.timingSafeEqual(h(a), h(b));
};
const sign = (text, secret) => crypto.createHmac('sha256', secret).update(text).digest('base64url');
const makeToken = (secret) => {
  const exp = String(Date.now() + 7 * 24 * 3600 * 1000);
  return exp + '.' + sign(exp, secret);
};
const goodToken = (token, secret) => {
  const [exp, sig] = String(token || '').split('.');
  return Boolean(exp && sig) && same(sig, sign(exp, secret)) && Number(exp) > Date.now();
};

/* ---------- حد لعدد الطلبات من نفس الجهاز ---------- */
function limit(max, minutes) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 5000) for (const [k, h] of hits) if (h.until < now) hits.delete(k);
    let h = hits.get(req.ip);
    if (!h || h.until < now) hits.set(req.ip, (h = { n: 0, until: now + minutes * 60000 }));
    if (++h.n > max) return res.status(429).json({ error: 'too_many' });
    next();
  };
}

export async function makeApp(db, env) {
  const col = (name) => db.collection(name);
  const id = () => crypto.randomUUID();

  if (!(await col('settings').findOne({ _id: 'main' }))) {
    await col('settings').insertOne({ _id: 'main', ...SETTINGS });
    await col('projects').insertMany(
      PROJECTS.map((p, order) => ({ _id: id(), ...p, cover: null, images: [], hidden: false, order, at: new Date() }))
    );
  }

  /* الإعدادات المحفوظة قبل إضافة قسم البرامج ما فيها apps */
  const readSettings = async () => ({ apps: SETTINGS.apps, ...(await col('settings').findOne({ _id: 'main' })) });
  const sorted = (name) => col(name).find({}).sort({ order: 1, at: -1 }).toArray();
  const flowers = (n) => col('flowers').find({}).sort({ at: -1 }).limit(n).toArray();
  const origins = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean);

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    const from = req.get('origin');
    if (from && origins.includes(from)) {
      res.set('Access-Control-Allow-Origin', from);
      res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
      res.set('Access-Control-Max-Age', '86400');
    }
    res.vary('Origin');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });
  app.use(express.json({ limit: '300kb' }));
  app.use((req, res, next) => {
    req.body ??= {};
    next();
  });

  app.get('/', (req, res) => res.json({ ok: true }));

  /* ---------- للزوار ---------- */
  app.get('/api/public', async (req, res) => {
    const [settings, projects, pictures, downloads, garden] = await Promise.all([
      readSettings(), sorted('projects'), sorted('pictures'), sorted('downloads'), flowers(150),
    ]);
    res.json({
      settings,
      projects: projects.filter((p) => !p.hidden),
      pictures,
      downloads: downloads.map(({ file, ...d }) => ({ ...d, file: { name: file.name, bytes: file.bytes } })),
      flowers: garden,
    });
  });

  app.post('/api/visit', limit(60, 60), async (req, res) => {
    const vid = str(req.body.vid, 40);
    if (!/^[\w-]{16,40}$/.test(vid) || /bot|crawl|spider|preview/i.test(req.get('user-agent') || '')) return res.json({ ok: true });
    const day = today();
    const first = await col('daily').updateOne({ _id: day + ':' + vid }, { $setOnInsert: { at: new Date() } }, { upsert: true });
    await Promise.all([
      col('visitors').updateOne({ _id: vid }, { $setOnInsert: { at: new Date() } }, { upsert: true }),
      col('days').updateOne({ _id: day }, { $inc: { views: 1, visitors: first.upsertedCount ? 1 : 0 } }, { upsert: true }),
    ]);
    res.json({ ok: true });
  });

  /* لايك واحد لكل متصفح على كل مشروع أو صورة، والضغطة الثانية تشيله */
  app.post('/api/like', limit(200, 60), async (req, res) => {
    const kind = str(req.body.kind, 20);
    const _id = str(req.body.id, 60);
    const vid = str(req.body.vid, 40);
    if (!LIKEABLE.includes(kind) || !/^[\w-]{16,40}$/.test(vid)) return res.status(400).json({ error: 'bad_request' });
    const item = await col(kind).findOne({ _id });
    if (!item || item.hidden) return res.status(404).json({ error: 'not_found' });
    const like = { _id: [kind, _id, vid].join(':') };
    const change = req.body.on === true
      ? (await col('likes').updateOne(like, { $setOnInsert: { item: _id, at: new Date() } }, { upsert: true })).upsertedCount
      : -(await col('likes').deleteOne(like)).deletedCount;
    if (change) await col(kind).updateOne({ _id }, { $inc: { likes: change } });
    res.json({ likes: (item.likes || 0) + change });
  });

  app.post('/api/flowers', limit(10, 60), async (req, res) => {
    const strokes = cleanStrokes(req.body.strokes);
    if (!strokes.length) return res.status(400).json({ error: 'empty' });
    const last = (await flowers(1))[0];
    const flower = { _id: id(), strokes, name: str(req.body.name, 24), n: (last?.n ?? -1) + 1, at: new Date() };
    await col('flowers').insertOne(flower);
    res.status(201).json(flower);
  });

  app.post('/api/messages', limit(5, 60), async (req, res) => {
    const m = { name: str(req.body.name, 80), email: str(req.body.email, 160), text: str(req.body.text, 4000) };
    if (req.body.website) return res.status(201).json({ ok: true }); // فخ للسبام
    if (!m.name || !m.text || !isEmail(m.email)) return res.status(400).json({ error: 'missing' });
    await col('messages').insertOne({ _id: id(), ...m, read: false, at: new Date() });
    res.status(201).json({ ok: true });
  });

  app.get('/api/downloads/:id/get', async (req, res) => {
    const d = await col('downloads').findOne({ _id: String(req.params.id) });
    if (!d) return res.status(404).json({ error: 'not_found' });
    await col('downloads').updateOne({ _id: d._id }, { $inc: { count: 1 } });
    const f = d.file;
    res.redirect(f.type === 'raw' ? f.url : f.url.replace('/upload/', '/upload/fl_attachment/'));
  });

  /* ---------- الأدمن ---------- */
  app.post('/api/login', limit(8, 15), (req, res) => {
    const ok = same(req.body.user, env.ADMIN_USER) & same(req.body.password, env.ADMIN_PASSWORD);
    if (!ok) return res.status(401).json({ error: 'wrong_login' });
    res.json({ token: makeToken(env.TOKEN_SECRET) });
  });

  const admin = express.Router();
  admin.use((req, res, next) => {
    const token = (req.get('authorization') || '').replace(/^Bearer /, '');
    if (!goodToken(token, env.TOKEN_SECRET)) return res.status(401).json({ error: 'login_needed' });
    next();
  });
  const onlyEditable = (req, res, next) =>
    EDITABLE.includes(req.params.kind) ? next() : res.status(404).json({ error: 'not_found' });

  async function cloudinarySign(params) {
    const text = Object.keys(params).sort().map((k) => k + '=' + params[k]).join('&');
    return crypto.createHash('sha1').update(text + env.CLOUDINARY_API_SECRET).digest('hex');
  }
  async function destroy(a) {
    if (!a?.publicId || !env.CLOUDINARY_API_SECRET) return;
    const params = { public_id: a.publicId, timestamp: Math.floor(Date.now() / 1000) };
    const body = new URLSearchParams({ ...params, api_key: env.CLOUDINARY_API_KEY, signature: await cloudinarySign(params) });
    await fetch(`https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/${a.type}/destroy`, { method: 'POST', body })
      .catch((e) => console.error('Cloudinary delete failed:', e.message));
  }
  const assetsOf = (d) => [d?.cover, ...(d?.images || []), d?.image, d?.file, d?.photo, ...(d?.apps || []).map((a) => a.icon)].filter(Boolean);
  const dropUnused = (before, after) => {
    const keep = new Set(assetsOf(after).map((a) => a.publicId));
    return Promise.all(assetsOf(before).filter((a) => !keep.has(a.publicId)).map(destroy));
  };

  admin.get('/all', async (req, res) => {
    const [settings, projects, pictures, downloads, garden, messages, days, visitors, flowerCount] = await Promise.all([
      readSettings(), sorted('projects'), sorted('pictures'), sorted('downloads'), flowers(300),
      col('messages').find({}).sort({ at: -1 }).limit(300).toArray(),
      col('days').find({}).sort({ _id: -1 }).limit(400).toArray(),
      col('visitors').countDocuments({}), col('flowers').countDocuments({}),
    ]);
    const byDay = new Map(days.map((d) => [d._id, d]));
    const last30 = Array.from({ length: 30 }, (_, i) => {
      const day = today(new Date(Date.now() - (29 - i) * 86400000));
      return { day, visitors: byDay.get(day)?.visitors || 0, views: byDay.get(day)?.views || 0 };
    });
    res.json({
      settings, projects, pictures, downloads, flowers: garden, messages,
      stats: { visitors, views: days.reduce((n, d) => n + (d.views || 0), 0), flowers: flowerCount, last30 },
    });
  });

  admin.post('/sign-upload', async (req, res) => {
    if (!env.CLOUDINARY_API_SECRET) return res.status(503).json({ error: 'cloudinary_missing' });
    const params = { folder: 'kawthar-garden', timestamp: Math.floor(Date.now() / 1000) };
    res.json({ ...params, signature: await cloudinarySign(params), apiKey: env.CLOUDINARY_API_KEY, cloud: env.CLOUDINARY_CLOUD_NAME });
  });

  admin.put('/settings', async (req, res) => {
    const before = await col('settings').findOne({ _id: 'main' });
    const doc = clean.settings(req.body);
    await col('settings').updateOne({ _id: 'main' }, { $set: doc });
    await dropUnused(before, doc);
    res.json({ _id: 'main', ...doc });
  });

  admin.put('/messages/:id', async (req, res) => {
    await col('messages').updateOne({ _id: String(req.params.id) }, { $set: { read: req.body.read === true } });
    res.json({ ok: true });
  });
  for (const kind of ['flowers', 'messages'])
    admin.delete(`/${kind}/:id`, async (req, res) => {
      await col(kind).deleteOne({ _id: String(req.params.id) });
      res.json({ ok: true });
    });

  admin.put('/order/:kind', onlyEditable, async (req, res) => {
    const ids = list(req.body.ids, 500, (v) => str(v, 60));
    await Promise.all(ids.map((_id, order) => col(req.params.kind).updateOne({ _id }, { $set: { order } })));
    res.json({ ok: true });
  });

  admin.post('/:kind', onlyEditable, async (req, res) => {
    const { kind } = req.params;
    const doc = clean[kind](req.body);
    const error = invalid[kind](doc);
    if (error) return res.status(400).json({ error });
    const top = (await sorted(kind))[0];
    const full = { _id: id(), ...doc, order: (top?.order ?? 1) - 1, at: new Date() };
    if (kind === 'downloads') full.count = 0;
    await col(kind).insertOne(full);
    res.status(201).json(full);
  });

  admin.put('/:kind/:id', onlyEditable, async (req, res) => {
    const { kind } = req.params;
    const _id = String(req.params.id);
    const before = await col(kind).findOne({ _id });
    if (!before) return res.status(404).json({ error: 'not_found' });
    const doc = clean[kind](req.body);
    const error = invalid[kind](doc);
    if (error) return res.status(400).json({ error });
    await col(kind).updateOne({ _id }, { $set: doc });
    await dropUnused(before, doc);
    res.json({ ...before, ...doc });
  });

  admin.delete('/:kind/:id', onlyEditable, async (req, res) => {
    const _id = String(req.params.id);
    const before = await col(req.params.kind).findOne({ _id });
    await col(req.params.kind).deleteOne({ _id });
    if (LIKEABLE.includes(req.params.kind)) await col('likes').deleteMany({ item: _id });
    await dropUnused(before, null);
    res.json({ ok: true });
  });

  app.use('/api/admin', admin);
  app.use((req, res) => res.status(404).json({ error: 'not_found' }));
  app.use((err, req, res, next) => {
    if (err.status && err.status < 500) return res.status(err.status).json({ error: 'bad_request' });
    console.error(err);
    res.status(500).json({ error: 'server_error' });
  });
  return app;
}
