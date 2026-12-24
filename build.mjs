// 從網表產生 docs/WIRING.zh-TW.md（接線表、零件清單、焊好後的量測值）
import { createRequire } from 'module';
import { writeFileSync, mkdirSync } from 'fs';
const H = createRequire(import.meta.url)('./hsh.js');

const pk = { N: '琴頸', M: '中間', B: '琴橋' };
const nm = { SER: '串並撥桿', ON_N: '頸開關', ON_M: '中開關', ON_B: '橋開關', PH_N: '頸相位', PH_M: '中相位', PH_B: '橋相位', MODE_N: '頸模式旋鈕', MODE_B: '橋模式旋鈕', RES: '共振電容旋鈕', DAMP: '共振峰旋鈕' };
const pt = Object.fromEntries(H.parts.map(p => [p.id, p.name.replace(/（.*）/, '')]));
const label = x => {
  const [a, b] = x.split('.');
  if (pk[a]) return pk[a] + b + (b.length === 1 ? '線' : '');
  if (nm[a]) return nm[a] + ' ' + b;
  if (pt[a]) return pt[a] + (b === '1' ? '（一端）' : '（另一端）');
  if (a === 'VOL') return '音量鍋 ' + b;
  if (a === 'TONE') return '音色鍋 ' + b;
  if (a === 'JACK') return '輸出孔' + b;
  return x;
};
const groups = [['N', '琴頸拾音器周邊'], ['M', '中間拾音器周邊'], ['B', '琴橋拾音器周邊'], ['串並', '串/並聯骨架'], ['輸出', '輸出段'], ['接地', '接地（全部集中在音量鍋背面）']];

let md = `# HSH 萬能線路接線表

> 這份檔案由 \`node build.mjs\` 從 \`hsh.js\` 的網表自動產生，跟模擬驗證用的是同一份資料。不要手改。

## 腳位編號

- DPDT 小撥桿：背面左排由上到下 1、2、3，右排 4、5、6；2、5 是中間腳。
- 4PDT 小撥桿：4 排，第 k 排由上到下 k1、k2、k3（中間腳 k2）。
- 旋轉開關：A 層中心腳 A、周圍 A1～A6；B 層 B、B1～B6。
- 位置：「開」「正相」＝ 2 接通 1；「關」「反相」＝ 2 接通 3；串並撥桿「串聯」＝ k2 接通 k1。撥桿方向每家不同，焊前用三用電表確認。
- 拾音器線色用 Seymour Duncan 色碼：黑＝北線圈起點、紅＝北線圈終點、白＝南線圈起點、綠＝南線圈終點。

## 接線表（同一行的點全部焊在一起）
`;
let joints = 0;
for (const [g, title] of groups) {
  md += `\n### ${title}\n\n| 焊點 | 接在一起的腳位 |\n|---|---|\n`;
  for (const n of H.nets.filter(n => n.where === g)) {
    const pts = n.pts.filter(p => p !== 'HOT' && p !== 'GND');
    joints += pts.length;
    md += `| ${n.id} | ${pts.map(label).join(' ＋ ')} |\n`;
  }
}

md += `\n共 ${joints} 個焊接點。\n\n## 零件清單\n\n| 零件 | 數量 | 用途 |\n|---|---|---|\n`;
const bom = [
  ['HSH 拾音器', '1 組', '兩顆雙線圈要四芯線'],
  ['4PDT on-on 小撥桿', '1', '串並撥桿'],
  ['DPDT on-on 小撥桿', '6', '三顆的開關、三顆的相位'],
  ['2 層 6 段旋轉開關', '2', '頸、橋模式旋鈕（擋片設 4 段）'],
  ['1 層 6 段旋轉開關', '2', '共振電容、共振峰'],
  ['500 kΩ A 型電位器', '2', '音量、音色'],
  ['電容', '7', H.parts.filter(p => p.type === 'C').map(p => p.name.replace(/（.*）/, '')).join('、')],
  ['電阻（1/4 W 金屬膜）', '6', H.parts.filter(p => p.type === 'R').map(p => p.name.replace(/（.*）/, '')).join('、')],
  ['6.3 mm 單聲道輸出孔', '1', ''],
  ['客製護板', '1', '13 個孔'],
];
for (const r of bom) md += `| ${r.join(' | ')} |\n`;

md += `\n## 焊好後怎麼測\n\n先不接音箱。導線插進輸出孔，音量開到最大，三用電表用電阻檔量導線尖端對套筒。下表用模擬時的拾音器數值（雙線圈每顆線圈 4.0～4.4 kΩ、單線圈 6.0 kΩ）算出，你的拾音器不同時數字會不一樣，但比例關係相同。\n\n| 設定 | 應量到 |\n|---|---|\n`;
const z = { ...H.defaultState(), ON_N: 1, ON_M: 1, ON_B: 1, MODE_N: 0, MODE_B: 0 };
const tests = [
  ['只開琴頸，串聯', { ON_N: 0 }], ['只開琴頸，並聯', { ON_N: 0, MODE_N: 1 }], ['只開琴頸，只留北', { ON_N: 0, MODE_N: 2 }],
  ['只開中間', { ON_M: 0 }], ['只開琴橋，串聯', { ON_B: 0 }], ['只開琴橋，並聯', { ON_B: 0, MODE_B: 1 }],
  ['頸＋橋（都串聯），兩顆並聯', { ON_N: 0, ON_B: 0 }], ['頸＋橋（都串聯），兩顆串聯', { ON_N: 0, ON_B: 0, SER: 1 }],
  ['三顆全開，全部串聯', { ON_N: 0, ON_M: 0, ON_B: 0, SER: 1 }], ['只開琴橋＋共振峰 22k', { ON_B: 0, DAMP: 5 }],
];
for (const [n, d] of tests) md += `| ${n} | ${(H.meterOhms({ ...z, ...d }) / 1000).toFixed(2)} kΩ |\n`;
md += `| 三顆全關 | 0 Ω（輸出接地，靜音） |\n`;

mkdirSync(new URL('./docs/', import.meta.url), { recursive: true });
writeFileSync(new URL('./docs/WIRING.zh-TW.md', import.meta.url), md);
console.log('docs/WIRING.zh-TW.md', joints, '個焊點');
