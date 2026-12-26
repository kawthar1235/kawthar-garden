export const INKS = ['#C62A29', '#F0A351', '#FED57D', '#FDD0D0', '#E6E3F7', '#98C1E9', '#5BA881', '#FFFFFF'];

/* نقاط الرسم تتحول لخط ناعم */
export function path(p) {
  if (p.length < 4) return `M${p[0]} ${p[1]}l.01 0`;
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length - 2; i += 2)
    d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
  return d + `L${p[p.length - 2]} ${p[p.length - 1]}`;
}

export const Strokes = ({ strokes }) =>
  strokes.map((s, i) => (
    <path key={i} d={path(s.p)} stroke={INKS[s.c]} strokeWidth={s.w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  ));

function fit(strokes) {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  for (const { p, w } of strokes)
    for (let i = 0; i < p.length; i += 2) {
      a = Math.min(a, p[i] - w / 2); c = Math.max(c, p[i] + w / 2);
      b = Math.min(b, p[i + 1] - w / 2); d = Math.max(d, p[i + 1] + w / 2);
    }
  const k = Math.min(2.4, 92 / Math.max(c - a, d - b, 1));
  return `translate(50 ${96 - (d - b) * k * 0.5}) scale(${k}) translate(${-(a + c) / 2} ${-(b + d) / 2})`;
}

/* الوردة المرسومة فوق ساق وورقتين. قاعدة الساق عند (50,150) */
export const Plant = ({ flower }) => (
  <g>
    <path d="M50 88C54 110 46 128 50 150" stroke="#2F6B4C" strokeWidth="5" fill="none" strokeLinecap="round" />
    <path d="M49 130C34 130 27 121 25 112C39 111 48 118 49 130ZM50 138C64 137 72 130 74 121C61 119 51 126 50 138Z" fill="#2F6B4C" />
    <g transform={fit(flower.strokes)}><Strokes strokes={flower.strokes} /></g>
  </g>
);

export const Flower = ({ flower, label, ...rest }) => (
  <svg viewBox="0 -4 100 156" role="img" aria-label={label} {...rest}>
    <Plant flower={flower} />
  </svg>
);

/* وردة عشوائية: لزر المفاجأة وللعينات */
export function randomStrokes(random = Math.random) {
  const pick = (list) => list[Math.floor(random() * list.length)];
  const petals = 5 + Math.floor(random() * 4);
  const c = pick([0, 1, 2, 3, 4, 5, 7]);
  const heart = pick([0, 1, 2].filter((x) => x !== c));
  const long = 38 + random() * 22;
  const turn = random() * 6;
  const out = [];
  for (let i = 0; i < petals; i++) {
    const t = turn + (i / petals) * Math.PI * 2;
    const at = (r, bend) => [Math.round(100 + Math.cos(t + bend) * r), Math.round(100 + Math.sin(t + bend) * r)];
    out.push({ c, w: Math.round(200 / petals), p: [...at(20, 0), ...at(long * 0.7, 0.12), ...at(long, 0)] });
  }
  out.push({ c: heart, w: 32, p: [98, 100, 102, 101] });
  return out;
}
