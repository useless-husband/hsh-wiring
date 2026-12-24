// HSH 萬能線路：網表＋被動電路模擬（verify.mjs 與 build.mjs 共用）
// 所有接點用「零件.腳位」命名；nets 是「焊在一起的點」，switches 描述每個位置哪些腳會接通。
(function () {
  // ---------- 線圈（拾音器） ----------
  // p/n：線圈兩端（Seymour Duncan 色碼）；R 直流電阻、L 電感；s 訊號權重（估計，琴頸弦振幅較大）；h 嗡嗡聲極性
  const coils = [
    { id: 'NN', pick: 'N', name: '琴頸北線圈', p: 'N.黑', n: 'N.紅', R: 4000, L: 2.1, s: 1.0, h: 1 },
    { id: 'NS', pick: 'N', name: '琴頸南線圈', p: 'N.白', n: 'N.綠', R: 4000, L: 2.1, s: 0.95, h: -1 },
    { id: 'M', pick: 'M', name: '中間單線圈', p: 'M.熱', n: 'M.地', R: 6000, L: 2.6, s: 0.85, h: 1 },
    { id: 'BN', pick: 'B', name: '琴橋北線圈', p: 'B.黑', n: 'B.紅', R: 4400, L: 2.3, s: 0.62, h: 1 },
    { id: 'BS', pick: 'B', name: '琴橋南線圈', p: 'B.白', n: 'B.綠', R: 4400, L: 2.3, s: 0.68, h: -1 }
  ];

  // ---------- 開關 ----------
  const dpdt = (a, b) => [[['2', '1'], ['5', '4']], [['2', '3'], ['5', '6']]];
  const rot2 = n => Array.from({ length: n }, (_, i) => [['A', 'A' + (i + 1)], ['B', 'B' + (i + 1)]]);
  const rot1 = n => Array.from({ length: n }, (_, i) => [['A', 'A' + (i + 1)]]);
  const fourpdt = [[1, 2, 3, 4].map(k => [k + '2', k + '1']), [1, 2, 3, 4].map(k => [k + '2', k + '3'])];

  const switches = [
    { id: 'SER', name: '拾音器串/並聯', part: '4PDT 小撥桿（on-on）', pos: ['並聯', '串聯'], map: [1, 0], contacts: fourpdt },
    { id: 'ON_N', name: '琴頸 開/關', part: 'DPDT 小撥桿（on-on）', pos: ['開', '關'], contacts: dpdt() },
    { id: 'ON_M', name: '中間 開/關', part: 'DPDT 小撥桿（on-on）', pos: ['開', '關'], contacts: dpdt() },
    { id: 'ON_B', name: '琴橋 開/關', part: 'DPDT 小撥桿（on-on）', pos: ['開', '關'], contacts: dpdt() },
    { id: 'PH_N', name: '琴頸 相位', part: 'DPDT 小撥桿（on-on）', pos: ['正相', '反相'], contacts: dpdt() },
    { id: 'PH_M', name: '中間 相位', part: 'DPDT 小撥桿（on-on）', pos: ['正相', '反相'], contacts: dpdt() },
    { id: 'PH_B', name: '琴橋 相位', part: 'DPDT 小撥桿（on-on）', pos: ['正相', '反相'], contacts: dpdt() },
    { id: 'MODE_N', name: '琴頸雙線圈模式', part: '2 層 6 段旋轉開關（擋片設 4 段）', pos: ['串聯', '並聯', '只留北', '只留南'], contacts: rot2(4) },
    { id: 'MODE_B', name: '琴橋雙線圈模式', part: '2 層 6 段旋轉開關（擋片設 4 段）', pos: ['串聯', '並聯', '只留北', '只留南'], contacts: rot2(4) },
    { id: 'RES', name: '共振電容', part: '1 層 6 段旋轉開關', pos: ['不加', '470p', '1n', '2.2n', '4.7n', '10n'], contacts: rot1(6) },
    { id: 'DAMP', name: '共振峰高度', part: '1 層 6 段旋轉開關', pos: ['最尖', '470k', '220k', '100k', '47k', '22k'], contacts: rot1(6) }
  ];
  // SER 的位置 0 = 並聯（按鍵顯示順序），實際接點 map 到 4PDT 的 A(串)/B(並)
  for (const s of switches) if (s.map) s.contacts = s.map.map(i => s.contacts[i]);

  // ---------- 被動元件 ----------
  const parts = [
    { id: 'Cr2', type: 'C', v: 470e-12, a: 'RES.A2', b: 'GND', name: '470 pF' },
    { id: 'Cr3', type: 'C', v: 1e-9, a: 'RES.A3', b: 'GND', name: '1 nF' },
    { id: 'Cr4', type: 'C', v: 2.2e-9, a: 'RES.A4', b: 'GND', name: '2.2 nF' },
    { id: 'Cr5', type: 'C', v: 4.7e-9, a: 'RES.A5', b: 'GND', name: '4.7 nF' },
    { id: 'Cr6', type: 'C', v: 10e-9, a: 'RES.A6', b: 'GND', name: '10 nF' },
    { id: 'Rd2', type: 'R', v: 470e3, a: 'DAMP.A2', b: 'GND', name: '470 kΩ' },
    { id: 'Rd3', type: 'R', v: 220e3, a: 'DAMP.A3', b: 'GND', name: '220 kΩ' },
    { id: 'Rd4', type: 'R', v: 100e3, a: 'DAMP.A4', b: 'GND', name: '100 kΩ' },
    { id: 'Rd5', type: 'R', v: 47e3, a: 'DAMP.A5', b: 'GND', name: '47 kΩ' },
    { id: 'Rd6', type: 'R', v: 22e3, a: 'DAMP.A6', b: 'GND', name: '22 kΩ' },
    { id: 'Ctb', type: 'C', v: 1e-9, a: 'VOL.3', b: 'VOL.2', name: '1 nF（防高音流失）' },
    { id: 'Rtb', type: 'R', v: 150e3, a: 'VOL.3', b: 'VOL.2', name: '150 kΩ（防高音流失）' },
    { id: 'Ct', type: 'C', v: 22e-9, a: 'TONE.2', b: 'GND', name: '22 nF（音色電容）' }
  ];

  // ---------- 焊點（同一組 = 焊在一起） ----------
  const humNets = H => [
    { id: H + '_X', where: H, pts: [H + '.黑', 'PH_' + H + '.2', 'MODE_' + H + '.A2', 'MODE_' + H + '.A4', 'MODE_' + H + '.B4'] },
    { id: H + '_Y', where: H, pts: [H + '.綠', 'PH_' + H + '.5', 'MODE_' + H + '.A3', 'MODE_' + H + '.B2', 'MODE_' + H + '.B3'] },
    { id: H + '_W', where: H, pts: [H + '.白', 'MODE_' + H + '.A'] },
    { id: H + '_R', where: H, pts: [H + '.紅', 'MODE_' + H + '.B', 'MODE_' + H + '.A1'] }
  ];
  const nets = [
    ...humNets('N'),
    { id: 'N_u', where: 'N', pts: ['PH_N.1', 'PH_N.6', 'ON_N.2'] },
    { id: 'N_w', where: 'N', pts: ['PH_N.3', 'PH_N.4', 'SER.12'] },
    { id: 'M_hot', where: 'M', pts: ['M.熱', 'PH_M.2'] },
    { id: 'M_gnd', where: 'M', pts: ['M.地', 'PH_M.5'] },
    { id: 'M_u', where: 'M', pts: ['PH_M.1', 'PH_M.6', 'ON_M.2'] },
    { id: 'M_w', where: 'M', pts: ['PH_M.3', 'PH_M.4', 'SER.32'] },
    { id: 'M_a', where: 'M', pts: ['ON_M.1', 'SER.22'] },
    ...humNets('B'),
    { id: 'B_u', where: 'B', pts: ['PH_B.1', 'PH_B.6', 'ON_B.2'] },
    { id: 'B_a', where: 'B', pts: ['ON_B.1', 'SER.42'] },
    { id: 'J1', where: '串並', pts: ['SER.11', 'SER.21', 'ON_N.6', 'ON_M.5'] },
    { id: 'J2', where: '串並', pts: ['SER.31', 'SER.41', 'ON_M.6', 'ON_B.5'] },
    { id: 'HOT', where: '輸出', pts: ['HOT', 'ON_N.1', 'ON_N.5', 'SER.23', 'SER.43', 'RES.A', 'DAMP.A', 'VOL.3', 'TONE.3', 'Ctb.1', 'Rtb.1'] },
    { id: 'OUT', where: '輸出', pts: ['VOL.2', 'Ctb.2', 'Rtb.2', 'JACK.尖'] },
    { id: 'TONE', where: '輸出', pts: ['TONE.2', 'Ct.1'] },
    ...[2, 3, 4, 5, 6].map(i => ({ id: 'RES' + i, where: '輸出', pts: ['RES.A' + i, 'Cr' + i + '.1'] })),
    ...[2, 3, 4, 5, 6].map(i => ({ id: 'DMP' + i, where: '輸出', pts: ['DAMP.A' + i, 'Rd' + i + '.1'] })),
    { id: 'GND', where: '接地', pts: ['GND', 'PH_B.3', 'PH_B.4', 'SER.13', 'SER.33', 'ON_B.6', 'VOL.1', 'Ct.2', 'Cr2.2', 'Cr3.2', 'Cr4.2', 'Cr5.2', 'Cr6.2', 'Rd2.2', 'Rd3.2', 'Rd4.2', 'Rd5.2', 'Rd6.2', 'JACK.套', '音量鍋背', '音色鍋背', 'N.裸線', 'M.地殼', 'B.裸線', '琴橋地線'] }
  ];
  // 元件腳位別名：parts 的 a/b 指到 net 裡的「元件.1/.2」
  const alias = {};
  for (const p of parts) {
    const a1 = p.id + '.1', b2 = p.id + '.2';
    if (p.a !== a1) alias[a1] = p.a; if (p.b !== b2) alias[b2] = p.b;
  }

  const defaultState = () => ({ SER: 0, ON_N: 0, ON_M: 1, ON_B: 0, PH_N: 0, PH_M: 0, PH_B: 0, MODE_N: 2, MODE_B: 0, RES: 0, DAMP: 0, vol: 10, tone: 10, rwrp: false });

  // ---------- 接點合併（union-find） ----------
  function netsFor(state) {
    const par = {};
    const f = x => { if (!(x in par)) par[x] = x; while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    const u = (a, b) => { par[f(a)] = f(b); };
    for (const n of nets) for (let i = 1; i < n.pts.length; i++) u(n.pts[0], n.pts[i]);
    for (const [k, v] of Object.entries(alias)) u(k, v);
    for (const s of switches) for (const [c, t] of s.contacts[state[s.id]]) u(s.id + '.' + c, s.id + '.' + t);
    return f;
  }

  // ---------- 複數小工具 ----------
  const C = (re, im = 0) => [re, im];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const abs = a => Math.hypot(a[0], a[1]);

  function solve(A, B) { // 高斯消去（部分選主元），B 為多組右手邊
    const n = A.length, m = B[0].length;
    for (let i = 0; i < n; i++) {
      let p = i; for (let r = i + 1; r < n; r++) if (abs(A[r][i]) > abs(A[p][i])) p = r;
      [A[i], A[p]] = [A[p], A[i]]; [B[i], B[p]] = [B[p], B[i]];
      const piv = A[i][i];
      for (let r = i + 1; r < n; r++) {
        const k = div(A[r][i], piv); if (!k[0] && !k[1]) continue;
        for (let c = i; c < n; c++) A[r][c] = sub(A[r][c], mul(k, A[i][c]));
        for (let c = 0; c < m; c++) B[r][c] = sub(B[r][c], mul(k, B[i][c]));
      }
    }
    const X = Array.from({ length: n }, () => Array(m).fill(C(0)));
    for (let i = n - 1; i >= 0; i--) for (let c = 0; c < m; c++) {
      let s = B[i][c]; for (let k = i + 1; k < n; k++) s = sub(s, mul(A[i][k], X[k][c]));
      X[i][c] = div(s, A[i][i]);
    }
    return X;
  }

  const taper = t => (Math.pow(10, 2 * t) - 1) / 99; // A 型（音量曲線）電位器

  // 解一次電路。load=false 時拿掉所有輸出端元件，只看拾音器網路本身。
  // 回傳：每顆線圈單獨 1 V 時在 at 節點的電壓（係數）、從 at 看進去的阻抗
  function analyze(state, freq, { load = true, at = 'OUT', meter = false } = {}) {
    const f = netsFor(state), w = 2 * Math.PI * freq, g = f('GND');
    const atNet = load ? f(at === 'OUT' ? 'VOL.2' : 'HOT') : f('HOT');
    if (f('HOT') === g) return { shorted: true, c: coils.map(() => C(0)), z: C(0) };
    const elems = []; // [netA, netB, 導納]
    const Y = z => div(C(1), z);
    if (load) {
      for (const p of parts) {
        const a = f(p.a), b = f(p.b);
        const z = p.type === 'R' ? C(p.v) : p.type === 'C' ? C(0, -1 / (w * p.v)) : C(p.r, w * p.v);
        elems.push([a, b, Y(z)]);
      }
      const v = Math.min(1, Math.max(0, state.vol / 10)), t = Math.min(1, Math.max(0, state.tone / 10));
      const rb = Math.max(1, 500e3 * taper(v)), rt = Math.max(1, 500e3 - rb);
      elems.push([f('VOL.3'), f('VOL.2'), Y(C(rt))], [f('VOL.2'), f('VOL.1'), Y(C(rb))]);
      elems.push([f('TONE.3'), f('TONE.2'), Y(C(Math.max(1, 500e3 * taper(t))))]);
      if (!meter) elems.push([f('VOL.2'), g, Y(C(1e6))], [f('VOL.2'), g, Y(C(0, -1 / (w * 600e-12)))]); // 音箱 1 MΩ＋導線 600 pF（電表模式不接）
    }
    const cz = coils.map(k => ({ a: f(k.p), b: f(k.n), y: Y(C(k.R, w * k.L)) }));
    const ids = new Set([atNet]);
    for (const e of elems) { ids.add(e[0]); ids.add(e[1]); }
    for (const k of cz) { ids.add(k.a); ids.add(k.b); }
    ids.delete(g);
    const idx = [...ids], pos = Object.fromEntries(idx.map((x, i) => [x, i])), n = idx.length;
    const A = Array.from({ length: n }, () => Array.from({ length: n }, () => C(0)));
    const st = (a, b, y) => {
      const i = pos[a], j = pos[b];
      if (i !== undefined) A[i][i] = add(A[i][i], y);
      if (j !== undefined) A[j][j] = add(A[j][j], y);
      if (i !== undefined && j !== undefined) { A[i][j] = sub(A[i][j], y); A[j][i] = sub(A[j][i], y); }
    };
    for (let i = 0; i < n; i++) A[i][i] = add(A[i][i], C(1e-12)); // 1 TΩ 漏電，避免浮接點讓矩陣奇異
    for (const e of elems) st(...e);
    for (const k of cz) st(k.a, k.b, k.y);
    // 右手邊：每顆線圈一欄（Norton 等效：e/Z 由 n 流向 p），最後一欄是 1 A 測試電流（求阻抗）
    const B = Array.from({ length: n }, () => Array.from({ length: coils.length + 1 }, () => C(0)));
    cz.forEach((k, c) => {
      if (k.a === k.b) return;
      if (pos[k.a] !== undefined) B[pos[k.a]][c] = add(B[pos[k.a]][c], k.y);
      if (pos[k.b] !== undefined) B[pos[k.b]][c] = sub(B[pos[k.b]][c], k.y);
    });
    B[pos[atNet]][coils.length] = C(1);
    const X = solve(A, B), r = X[pos[atNet]];
    return { shorted: false, c: r.slice(0, coils.length), z: r[coils.length] };
  }

  // 頻率響應：訊號 = Σ 係數 × 弦振動權重
  function response(state, freqs) {
    return freqs.map(fq => {
      const { c } = analyze(state, fq);
      let s = C(0); c.forEach((x, i) => { s = add(s, mul(x, C(coils[i].s))); });
      return abs(s);
    });
  }
  function hum(state) {
    const { c } = analyze(state, 60);
    let s = C(0); c.forEach((x, i) => { const h = coils[i].h * (coils[i].id === 'M' && state.rwrp ? -1 : 1); s = add(s, mul(x, C(h))); });
    return abs(s);
  }

  // 用開關狀態寫出白話描述
  function describe(st) {
    const on = ['N', 'M', 'B'].filter(p => st['ON_' + p] === 0);
    if (!on.length) return { text: '三顆都關：輸出接地，完全靜音', on };
    const nm = { N: '琴頸', M: '中間', B: '琴橋' };
    const mode = p => p === 'M' ? '單線圈' : ['雙線圈串聯', '雙線圈並聯', '只留北線圈', '只留南線圈'][st['MODE_' + p]];
    let t = on.map(p => nm[p] + '（' + mode(p) + '）').join(' ＋ ');
    if (on.length > 1) {
      t += st.SER ? '，三顆之間串聯' : '，三顆之間並聯';
      if (on.length === 2) t = t.replace('三顆之間', '兩顆之間');
      const rev = on.filter(p => st['PH_' + p] === 1);
      if (rev.length && rev.length < on.length) {
        if (on.length === 2) t += '，兩顆彼此反相';
        else { const odd = rev.length === 1 ? rev : on.filter(p => !rev.includes(p)); t += '，' + nm[odd[0]] + '跟另外兩顆反相'; }
      }
    }
    return { text: t, on };
  }

  // 焊好後用三用電表量輸出孔尖端對套筒的直流電阻（Ω）
  const meterOhms = state => abs(analyze({ ...state, vol: 10 }, 0.01, { meter: true }).z);

  const api = { meterOhms, coils, switches, parts, nets, alias, defaultState, netsFor, analyze, response, hum, describe, abs };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.HSH = api;
})();
