// 窮舉所有開關組合，檢查線路沒有錯，並統計不重複的聲音數
import { createRequire } from 'module';
import { writeFileSync } from 'fs';
const H = createRequire(import.meta.url)('./hsh.js');
const { coils, analyze, describe, abs } = H;

const states = [];
for (let SER = 0; SER < 2; SER++) for (let on = 0; on < 8; on++) for (let ph = 0; ph < 8; ph++) for (let mn = 0; mn < 4; mn++) for (let mb = 0; mb < 4; mb++)
  states.push({ ...H.defaultState(), SER, ON_N: on & 1, ON_M: (on >> 1) & 1, ON_B: (on >> 2) & 1, PH_N: ph & 1, PH_M: (ph >> 1) & 1, PH_B: (ph >> 2) & 1, MODE_N: mn, MODE_B: mb });

const want = (st, id) => {
  const c = coils.find(k => k.id === id), p = c.pick;
  if (st['ON_' + p]) return false;
  if (p === 'M') return true;
  const m = st['MODE_' + p];
  return m < 2 || (m === 2 ? id.endsWith('N') : id.endsWith('S'));
};
// 每顆拾音器（含模式）自己的阻抗，用來核對串並聯
const zc = (id, f) => { const k = coils.find(c => c.id === id); return [k.R, 2 * Math.PI * f * k.L]; };
const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]];
const cinv = a => { const d = a[0] ** 2 + a[1] ** 2; return [a[0] / d, -a[1] / d]; };
const elemZ = (st, p, f) => {
  if (p === 'M') return zc('M', f);
  const a = zc(p + 'N', f), b = zc(p + 'S', f), m = st['MODE_' + p];
  return m === 0 ? cadd(a, b) : m === 1 ? cinv(cadd(cinv(a), cinv(b))) : m === 2 ? a : b;
};

const errors = [], seen = new Map();
const F = [1000, 5000];
for (const st of states) {
  const on = ['N', 'M', 'B'].filter(p => !st['ON_' + p]);
  const r = F.map(f => analyze(st, f, { load: false }));
  if (r[0].shorted !== (on.length === 0)) errors.push(['短路狀態不對', st]);
  if (r[0].shorted) { seen.set('MUTE', seen.get('MUTE') || st); continue; }
  // 1) 該發聲的線圈有訊號、不該的完全為 0
  coils.forEach((k, i) => {
    const a = abs(r[0].c[i]);
    if (want(st, k.id) && a < 1e-3) errors.push(['線圈沒接上', k.id, describe(st).text]);
    if (!want(st, k.id) && a > 1e-6) errors.push(['不該出聲的線圈有訊號', k.id, describe(st).text]);
  });
  // 2) 阻抗核對：串聯 = 相加、並聯 = 倒數相加
  const zs = on.map(p => elemZ(st, p, 1000));
  const expect = on.length === 1 || st.SER ? zs.reduce(cadd) : cinv(zs.map(cinv).reduce(cadd));
  const zr = r[0].z, err = abs([zr[0] - expect[0], zr[1] - expect[1]]) / abs(expect);
  if (err > 1e-3) errors.push(['阻抗不符', describe(st).text, err]);
  // 3) 相位：同一顆拾音器的線圈係數正負號要跟相位開關一致（以單顆開著時檢查）
  if (on.length === 1) {
    const p = on[0], sign = st['PH_' + p] ? -1 : 1;
    coils.forEach((k, i) => { if (want(st, k.id) && Math.sign(r[0].c[i][0]) !== sign) errors.push(['相位錯', k.id, describe(st).text]); });
  }
  // 4) 不重複聲音：係數向量（兩個頻率）＋阻抗，整體極性反過來視為同一種
  let v = r.flatMap(x => x.c.flatMap(c => c)).concat(r.flatMap(x => x.z));
  const first = v.findIndex(x => Math.abs(x) > 1e-6);
  if (v[first] < 0) v = v.map((x, i) => i < 20 ? -x : x);
  const key = v.map((x, i) => i < 20 ? (Math.round(x * 1000) / 1000 + 0).toFixed(3) : x.toPrecision(3)).join(',');
  if (!seen.has(key)) seen.set(key, st);
}

const uniq = [...seen.values()];
const byCount = [0, 0, 0, 0];
for (const st of uniq) byCount[describe(st).on.length]++;
const tone = 6 * 6;
const out = {
  states: states.length,
  errors: errors.length,
  unique: uniq.length,
  unique_sounding: uniq.length - 1,
  byPickups: { one: byCount[1], two: byCount[2], three: byCount[3], mute: byCount[0] },
  withToneCircuits: (uniq.length - 1) * tone
};
console.log(JSON.stringify(out, null, 2));
if (errors.length) console.log(errors.slice(0, 20));
// 回歸檢查：理論值 單顆 9（頸 4＋中 1＋橋 4）、兩顆 96、三顆 128
const expect = { one: 9, two: 96, three: 128, mute: 1 };
const bad = errors.length > 0 || Object.entries(expect).some(([k, v]) => out.byPickups[k] !== v);
writeFileSync(new URL('./results.json', import.meta.url), JSON.stringify(out, null, 2));
if (bad) { console.error('驗證失敗'); process.exit(1); }
console.log('驗證通過：' + out.states + ' 種開關組合、0 錯誤、' + out.unique_sounding + ' 種不重複接法');
