import { demo } from './demo.js';

const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export const isDemo = !BASE;
export const SITE = import.meta.env.VITE_SITE_URL || (isDemo ? 'index.html' : '');

const KEY = 'kg-admin';
let token = '';
try { token = localStorage.getItem(KEY) || ''; } catch { /* المتصفح مانع التخزين */ }
export const hasToken = () => Boolean(token);
export function setToken(t) {
  token = t;
  try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY); } catch { /* يبقى في الذاكرة */ }
}

const MESSAGES = {
  wrong_login: 'اسم المستخدم أو كلمة المرور غلط.',
  too_many: 'محاولات كثيرة. انتظري ربع ساعة وجرّبي مرة ثانية.',
  login_needed: 'انتهت الجلسة. سجّلي دخولك من جديد.',
  cloudinary_missing: 'بيانات Cloudinary ناقصة. أضيفيها في Environment على Render.',
  not_found: 'هذا العنصر محذوف. حدّثي الصفحة.',
};

export async function call(method, path, body) {
  if (isDemo) return demo(method, path, body);
  let res;
  try {
    res = await fetch(BASE + '/api' + path, {
      method,
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: 'Bearer ' + token }) },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('ما قدرنا نوصل للسيرفر. تأكدي من VITE_API_URL و ALLOWED_ORIGINS، أو انتظري دقيقة إذا كان نايم.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const known = MESSAGES[data.error] || (/[\u0600-\u06FF]/.test(data.error || '') ? data.error : 'صار خطأ في السيرفر. شوفي Logs في Render.');
    throw Object.assign(new Error(known), { status: res.status });
  }
  return data;
}

async function demoAsset(file) {
  const base = { publicId: '', name: file.name, bytes: file.size };
  if (!file.type.startsWith('image/')) return { ...base, type: 'raw', url: 'https://example.com/' + encodeURIComponent(file.name) };
  const img = await createImageBitmap(file);
  const k = Math.min(1, 700 / Math.max(img.width, img.height));
  const c = Object.assign(document.createElement('canvas'), { width: img.width * k, height: img.height * k });
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return { ...base, type: 'image', url: c.toDataURL('image/webp', 0.8) };
}

/* الملف يروح من متصفحك إلى Cloudinary مباشرة، والسيرفر يعطي التصريح فقط */
export async function upload(file, onProgress = () => {}) {
  if (isDemo) return demoAsset(file);
  const s = await call('POST', '/admin/sign-upload');
  const form = new FormData();
  form.append('file', file);
  form.append('folder', s.folder);
  form.append('timestamp', s.timestamp);
  form.append('signature', s.signature);
  form.append('api_key', s.apiKey);
  return new Promise((done, fail) => {
    const x = new XMLHttpRequest();
    x.open('POST', `https://api.cloudinary.com/v1_1/${s.cloud}/auto/upload`);
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    x.onerror = () => fail(new Error('انقطع الرفع. جرّبي مرة ثانية.'));
    x.onload = () => {
      let r = {};
      try { r = JSON.parse(x.responseText); } catch { /* رد غير مفهوم */ }
      if (x.status !== 200) return fail(new Error('Cloudinary رفض الملف: ' + (r.error?.message || x.status)));
      done({ url: r.secure_url, publicId: r.public_id, type: r.resource_type, name: file.name, bytes: r.bytes });
    };
    x.send(form);
  });
}
