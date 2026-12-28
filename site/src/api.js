import { demo } from './demo.js';

const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export const isDemo = !BASE;

export async function call(method, path, body, token) {
  if (isDemo) return demo(method, path, body);
  const res = await fetch(BASE + '/api' + path, {
    method,
    headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: 'Bearer ' + token }) },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'server_error'), { status: res.status });
  return data;
}

export const downloadUrl = (id) => (isDemo ? null : `${BASE}/api/downloads/${id}/get`);

/* يطلب من Cloudinary نسخة خفيفة. ملفات HEIC و PDF ما يعرضها المتصفح كصورة، فنطلبها JPG */
export const small = (url, width) =>
  url.includes('res.cloudinary.com')
    ? url.replace('/upload/', `/upload/f_auto,q_auto,c_limit,w_${width}/`).replace(/\.(heic|heif|pdf)$/i, '.jpg')
    : url;
