import { useEffect, useRef, useState } from 'react';
import { upload } from './api.js';

/* يطلب من Cloudinary نسخة خفيفة. ملفات HEIC و PDF ما يعرضها المتصفح كصورة، فنطلبها JPG */
export const small = (url, width) =>
  url.includes('res.cloudinary.com')
    ? url.replace('/upload/', `/upload/f_auto,q_auto,c_limit,w_${width}/`).replace(/\.(heic|heif|pdf)$/i, '.jpg')
    : url;
export const say = (v) => v?.ar || v?.en || '';
export const when = (d) => new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(d));
export const weight = (b) => (b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1000)) + ' KB');

/* ضغطتين للحذف بدل نافذة مزعجة */
export function Delete({ onYes, label = 'حذف' }) {
  const [sure, setSure] = useState(false);
  useEffect(() => {
    if (!sure) return;
    const id = setTimeout(() => setSure(false), 4000);
    return () => clearTimeout(id);
  }, [sure]);
  return <button type="button" className={'mini' + (sure ? ' sure' : '')} onClick={() => (sure ? onYes() : setSure(true))}>{sure ? 'متأكدة؟ احذفي' : label}</button>;
}

export function Both({ label, value, onChange, long, id }) {
  const Tag = long ? 'textarea' : 'input';
  return (
    <fieldset className="both">
      <legend>{label}</legend>
      <label>عربي<Tag id={id + '-ar'} dir="rtl" rows={long} value={value?.ar || ''} onChange={(e) => onChange({ ...value, ar: e.target.value })} /></label>
      <label>English<Tag id={id + '-en'} dir="ltr" rows={long} value={value?.en || ''} onChange={(e) => onChange({ ...value, en: e.target.value })} /></label>
    </fieldset>
  );
}

export function Drop({ label, accept, multiple, onDone, onBusy, toast }) {
  const [over, setOver] = useState(false);
  const [progress, setProgress] = useState(null);
  const input = useRef(null);
  async function take(files) {
    files = [...files].slice(0, multiple ? 20 : 1);
    if (!files.length || progress) return;
    onBusy?.(true);
    const out = [];
    try {
      for (const [i, f] of files.entries()) {
        const where = files.length > 1 ? `${i + 1} من ${files.length}` : f.name;
        setProgress({ where, pct: 0 });
        out.push(await upload(f, (pct) => setProgress({ where, pct })));
      }
    } catch (e) {
      toast({ text: e.message, bad: true });
    }
    setProgress(null);
    onBusy?.(false);
    if (input.current) input.current.value = '';
    if (out.length) await onDone(multiple ? out : out[0]);
  }
  return (
    <label className={'drop' + (over ? ' over' : '')} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}>
      <input ref={input} type="file" accept={accept} multiple={multiple} disabled={Boolean(progress)} onChange={(e) => take(e.target.files)} />
      {progress ? <span role="status">نرفع {progress.where} <progress max="100" value={progress.pct} /></span> : <span>{label}</span>}
    </label>
  );
}

/* أزرار الترتيب */
export function Move({ items, i, kind, act, call }) {
  const go = (n) => {
    const ids = items.map((x) => x._id);
    [ids[i], ids[i + n]] = [ids[i + n], ids[i]];
    act(() => call('PUT', '/admin/order/' + kind, { ids }));
  };
  return (
    <>
      <button type="button" className="mini" disabled={i === 0} onClick={() => go(-1)}>قدّميه</button>
      <button type="button" className="mini" disabled={i === items.length - 1} onClick={() => go(1)}>أخّريه</button>
    </>
  );
}
