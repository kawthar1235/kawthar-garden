import { useEffect, useMemo, useRef, useState } from 'react';
import { call } from './api.js';
import { INKS, Strokes, Plant, Flower, randomStrokes } from './flower.jsx';

/* الجزيرة على شكل حرف K، والورود تنزرع على امتداد خطوطه */
const LIMBS = [[[165, 95], [165, 400]], [[455, 95], [205, 262]], [[250, 245], [475, 400]]];
const LAND = LIMBS.map(([a, b]) => `M${a}L${b}`).join('');
const LENGTHS = LIMBS.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]));
const TOTAL = LENGTHS.reduce((x, y) => x + y);

function spot(n) {
  let along = ((n * 0.618034 + 0.07) % 1) * TOTAL;
  let i = 0;
  while (along > LENGTHS[i]) along -= LENGTHS[i++];
  const [a, b] = LIMBS[i];
  const k = along / LENGTHS[i];
  const side = (((n * 0.754878) % 1) - 0.5) * 84;
  const nx = -(b[1] - a[1]) / LENGTHS[i], ny = (b[0] - a[0]) / LENGTHS[i];
  return [a[0] + (b[0] - a[0]) * k + nx * side, a[1] + (b[1] - a[1]) * k + ny * side];
}
const TUFTS = Array.from({ length: 70 }, (_, i) => spot(i * 3 + 1000.5));

function Island({ flowers, fresh, t }) {
  const placed = useMemo(
    () => flowers.slice(0, 40).map((f) => ({ f, at: spot(f.n ?? 0) })).sort((a, b) => a.at[1] - b.at[1]),
    [flowers]
  );
  return (
    <svg className="island" viewBox="55 -45 540 570" role="img" aria-label={t.count(flowers.length)}>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="132">
        <path d={LAND} stroke="#17382B" opacity=".28" transform="translate(14 56)" />
        <path d={LAND} stroke="#8A5A3B" transform="translate(0 34)" />
        <path d={LAND} stroke="#6E4630" transform="translate(0 34)" strokeDasharray="3 46" strokeLinecap="butt" />
        <path d={LAND} stroke="#5E7F3C" transform="translate(0 9)" />
        <path d={LAND} stroke="#9CA362" />
      </g>
      <g stroke="#6F8A45" strokeWidth="3" strokeLinecap="round" fill="none">
        {TUFTS.map(([x, y], i) => <path key={i} d={`M${x} ${y}l-5 -10M${x} ${y}l1 -14M${x} ${y}l7 -9`} />)}
      </g>
      {placed.map(({ f, at }) => (
        <g key={f._id} transform={`translate(${at[0] - 27} ${at[1] - 81}) scale(.54)`}>
          <g className={f._id === fresh ? 'grow' : ''}><Plant flower={f} /><title>{f.name ? t.by(f.name) : t.anon}</title></g>
        </g>
      ))}
    </svg>
  );
}

const SIZES = [7, 16, 30];

export default function Garden({ t, flowers, onPlant }) {
  const [strokes, setStrokes] = useState([]);
  const [ink, setInk] = useState(0);
  const [size, setSize] = useState(1);
  const [name, setName] = useState('');
  const [state, setState] = useState('draw'); // draw | busy | done
  const [error, setError] = useState('');
  const [fresh, setFresh] = useState('');
  const [all, setAll] = useState(false);
  const drawing = useRef(null);
  const land = useRef(null);

  const at = (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM().inverse());
    return [p.x, p.y].map((v) => Math.round(Math.min(200, Math.max(0, v))));
  };
  const down = (e) => {
    if (state !== 'draw' || drawing.current !== null || strokes.length >= 80) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = e.pointerId;
    const p = at(e);
    setError('');
    setStrokes((s) => [...s, { c: ink, w: SIZES[size], p }]);
  };
  const move = (e) => {
    if (drawing.current !== e.pointerId) return;
    const [x, y] = at(e);
    setStrokes((s) => {
      const last = s[s.length - 1];
      const n = last.p.length;
      if (n >= 800 || Math.hypot(x - last.p[n - 2], y - last.p[n - 1]) < 3) return s;
      return [...s.slice(0, -1), { ...last, p: [...last.p, x, y] }];
    });
  };
  const up = (e) => { if (drawing.current === e.pointerId) drawing.current = null; };

  async function plant() {
    if (!strokes.length) return setError(t.errEmpty);
    setState('busy');
    setError('');
    try {
      const f = await call('POST', '/flowers', { strokes, name });
      setFresh(f._id);
      onPlant(f);
      setState('done');
    } catch (e) {
      setError(e.status === 429 ? t.errMany : t.errNet);
      setState('draw');
    }
  }
  useEffect(() => {
    if (!fresh) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    land.current?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }, [fresh]);

  return (
    <section className="garden" id="garden">
      <div className="wrap">
        <div className="g-land" ref={land}>
          <h2>{t.gardenTitle}</h2>
          <p className="lead">{t.gardenText}</p>
          <Island flowers={flowers} fresh={fresh} t={t} />
        </div>
        <div className="paper">
          <i className="tape a" />
          <div className="board">
            <div className="inks" role="group" aria-label={t.board}>
              {INKS.map((c, i) => <button key={c} style={{ '--c': c }} aria-label={t.color[i]} aria-pressed={ink === i} onClick={() => setInk(i)} />)}
            </div>
            <svg className="canvas" viewBox="0 0 200 200" role="img" aria-label={t.board} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
              <Strokes strokes={strokes} />
            </svg>
            <div className="sizes">
              {SIZES.map((w, i) => <button key={w} aria-label={t.size[i]} aria-pressed={size === i} onClick={() => setSize(i)}><i style={{ width: w * 0.8, height: w * 0.8, background: INKS[ink] }} /></button>)}
              <button className="txt" disabled={!strokes.length || state !== 'draw'} onClick={() => setStrokes((s) => s.slice(0, -1))}>{t.undo}</button>
              <button className="txt" disabled={!strokes.length || state !== 'draw'} onClick={() => setStrokes([])}>{t.clear}</button>
              <button className="txt" disabled={state !== 'draw'} onClick={() => { setError(''); setStrokes(randomStrokes()); }}>{t.surprise}</button>
            </div>
          </div>
          {state === 'done' ? (
            <div className="after" role="status"><p>{t.planted}</p><button className="btn" onClick={() => { setStrokes([]); setState('draw'); }}>{t.another}</button></div>
          ) : (
            <>
              <p className="hint">{t.hint}</p>
              <div className="after">
                <input id="flower-name" maxLength="24" value={name} aria-label={t.yourName} placeholder={t.yourName} autoComplete="given-name" onChange={(e) => setName(e.target.value)} />
                <button className="btn green" disabled={state === 'busy'} onClick={plant}>{state === 'busy' ? t.planting : t.plant}</button>
              </div>
            </>
          )}
          {error && <p className="err" role="alert">{error}</p>}
        </div>
        {flowers.length > 0 && (
          <div className="every">
            <p><span>{t.count(flowers.length)}</span><button className="btn" aria-expanded={all} onClick={() => setAll(!all)}>{all ? t.less : t.all}</button></p>
            {all && <ul>{flowers.map((f) => <li key={f._id}><Flower flower={f} label={f.name ? t.by(f.name) : t.anon} /><span dir="auto">{f.name}</span></li>)}</ul>}
          </div>
        )}
      </div>
    </section>
  );
}
