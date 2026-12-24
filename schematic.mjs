// 產生 HSH 萬能線路電路圖（schematic.html）
import { writeFileSync } from 'fs';
const o = [];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P = (d, c = 'w') => o.push(`<path class="${c}" d="${d}"/>`);
const T = (x, y, s, c = 't', a = 'start') => o.push(`<text x="${x}" y="${y}" class="${c}" text-anchor="${a}">${esc(s)}</text>`);
const dot = (x, y) => o.push(`<circle class="dot" cx="${x}" cy="${y}" r="3.5"/>`);
const lug = (x, y) => o.push(`<circle class="lug" cx="${x}" cy="${y}" r="4"/>`);
const G = (x, y, f) => { o.push(`<g transform="translate(${x},${y})">`); f(); o.push('</g>'); };
const gnd = (x, y) => P(`M${x - 9} ${y}H${x + 9}M${x - 6} ${y + 5}H${x + 6}M${x - 3} ${y + 10}H${x + 3}`);
const coil = (x, y1, y2) => { const r = 8, s = (y1 + y2) / 2 - 4 * r, e = s + 8 * r; let d = `M${x} ${y1}V${s}`; for (let i = 0; i < 4; i++) d += `a${r} ${r} 0 0 1 0 ${2 * r}`; P(d + `V${y2}`); };
const capV = (x, y) => P(`M${x - 10} ${y}H${x + 10}M${x - 10} ${y + 8}H${x + 10}`, 'w thick'); // 兩片極板 y..y+8
const resV = (x, y1, y2) => o.push(`<rect class="box" x="${x - 5}" y="${y1}" width="10" height="${y2 - y1}"/>`);
const hop = x => `H${x - 6}a6 6 0 0 1 12 0`;
// 單刀雙擲：中間腳 (cx,cy)，上腳 (cx+60,cy-20)、下腳 (cx+60,cy+20)；撥桿畫在上腳
function spdt(cx, cy, c, u, d, un, dn) {
  lug(cx, cy); lug(cx + 60, cy - 20); lug(cx + 60, cy + 20);
  P(`M${cx + 3} ${cy - 2}L${cx + 55} ${cy - 18}`, 'w lever');
  T(cx - 8, cy - 8, c, 'n', 'end');
  T(cx + 60, cy - 30, u + (un ? ' ' + un : ''), 'n', 'middle');
  T(cx + 60, cy + 38, d + (dn ? ' ' + dn : ''), 'n', 'middle');
}
const arrowL = (x, y) => P(`M${x + 9} ${y - 5}L${x} ${y}L${x + 9} ${y + 5}`);
const link = (x, y1, y2) => P(`M${x} ${y1}V${y2}`, 'mech');
const frame = (w, h, title, sub) => { o.push(`<rect class="frame" x="0" y="0" width="${w}" height="${h}" rx="6"/>`); T(16, 30, title, 'h'); if (sub) T(16 + title.length * 18 + 14, 30, sub, 'm'); };

// ---------- 相位＋開關（三顆共用） ----------
function phaseOn(yX, yY, uY, wY, on1, on2, L) {
  const p1 = yX + 40, p2 = yY - 40;
  T(640, 44, '相位撥桿', 'b', 'middle');
  spdt(640, p1, '2', '1', '3', '正相', ''); spdt(640, p2, '5', '4', '6', '', '反相');
  link(668, p1 - 9, p2 - 9);
  P(`M704 ${p1 - 20}H760V${p2 + 20}H704`); // 1–6
  P(`M704 ${p1 + 20}H740V${p2 - 20}H704`); // 3–4
  dot(760, uY); dot(740, wY);
  P(`M760 ${uY}H816`);
  T(850, on1 - 62, '開關撥桿', 'b', 'middle');
  spdt(820, on1, '2', '1', '3', '開', ''); spdt(820, on2, '5', '4', '6', '', '關');
  link(848, on1 - 9, on2 - 9);
  P(`M884 ${on1 - 20}H930`); T(936, on1 - 15, 'a → ' + L.a, 'net');
  P(`M740 ${wY}${hop(760)}H930`);
  if (L.b) T(936, wY + 5, 'b → ' + L.b, 'net'); else { P(`M930 ${wY}V${wY + 12}`); gnd(930, wY + 12); T(946, wY + 5, 'b → 地', 'net'); }
  P(`M816 ${on2}H792`); T(786, on2 + 5, L.s5, 'net', 'end');
  P(`M884 ${on2 + 20}H930`);
  if (L.s6) T(936, on2 + 25, L.s6, 'net'); else { P(`M930 ${on2 + 20}V${on2 + 30}`); gnd(930, on2 + 30); T(946, on2 + 25, '地', 'net'); }
}

// ---------- 雙線圈模組 ----------
function humbucker(name, L) {
  frame(1040, 400, name, '四芯線・Seymour Duncan 色碼');
  P(`M60 201V60H600V100H636`); // X：B4 → 黑 → A2 → A4 → 相位 2
  P(`M100 209V340H600V300H636`); // Y：B3 → B2 → 綠 → A3 → 相位 5
  [300, 460, 540].forEach(x => dot(x, 60)); [140, 300, 500].forEach(x => dot(x, 340));
  coil(300, 60, 170); coil(300, 240, 340);
  T(316, 120, '北線圈', 'b'); T(316, 295, '南線圈', 'b');
  T(290, 82, '黑', 'c', 'end'); T(290, 162, '紅', 'c', 'end'); T(290, 256, '白', 'c', 'end'); T(290, 332, '綠', 'c', 'end');
  dot(300, 170);
  // A 層：中心接白
  P(`M300 240H376`);
  lug(380, 240); [420, 460, 500, 540].forEach(x => lug(x, 205));
  P(`M383 237L417 208`, 'w lever'); T(372, 262, 'A', 'n', 'end');
  P(`M420 201V170H300`); P(`M460 201V60`); P(`M500 209V340`); P(`M540 201V60`);
  ['A1', 'A2', 'A3', 'A4'].forEach((s, i) => T(426 + i * 40, 226, s, 'n'));
  T(400, 296, '模式旋鈕 A 層', 'b');
  // B 層：中心接紅
  P(`M300 170H234`);
  lug(230, 170); [180, 140, 100, 60].forEach(x => lug(x, 205));
  P(`M227 173L183 202`, 'w lever'); T(236, 160, 'B', 'n');
  P(`M140 209V340`);
  ['B1', 'B2', 'B3', 'B4'].forEach((s, i) => T(186 - i * 40, 226, s, 'n'));
  T(186, 246, '空', 'm');
  T(224, 140, '模式旋鈕 B 層', 'b', 'end');
  T(60, 384, '模式旋鈕位置：1 串聯　2 並聯　3 只留北線圈　4 只留南線圈（圖上畫在 1）', 'm');
  phaseOn(60, 340, 170, 230, 170, 360, L);
}
function single() {
  frame(1040, 320, '中間單線圈');
  P(`M300 60H600V100H636`); P(`M300 260H600V220H636`);
  coil(300, 60, 260); T(322, 165, '單線圈', 'b');
  T(290, 82, '熱線', 'c', 'end'); T(290, 252, '地線', 'c', 'end');
  T(60, 304, '中間地線接相位撥桿，不要直接接地；外殼／裸線才接地', 'm');
  phaseOn(60, 260, 140, 180, 140, 280, { a: '串並撥桿 22', b: '串並撥桿 32', s5: 'J1', s6: 'J2' });
}

// ---------- 串並撥桿 ----------
function serSwitch() {
  frame(600, 470, '串並撥桿', '4PDT・上＝串聯 下＝並聯');
  const rows = [['頸 b', 'J1', null], ['中 a', 'J1', 'HOT'], ['中 b', 'J2', null], ['橋 a', 'J2', 'HOT']];
  rows.forEach(([inp, up, dn], k) => {
    const cy = 90 + k * 100, n = k + 1;
    P(`M150 ${cy}H216`); T(144, cy + 5, inp, 'net', 'end');
    spdt(220, cy, n + '2', n + '1', n + '3', '', '');
    P(`M284 ${cy - 20}H340`); T(346, cy - 15, up, 'net');
    P(`M284 ${cy + 20}H340`);
    if (dn) T(346, cy + 25, dn, 'net'); else { P(`M340 ${cy + 20}V${cy + 30}`); gnd(340, cy + 30); T(356, cy + 25, '地', 'net'); }
  });
  link(248, 81, 381);
  T(30, 450, '撥到上面：四組中間腳都接上腳（11、21、31、41）＝ 串聯', 'm');
}

// ---------- 輸出段 ----------
function rotaryBank(x0, title, vals, kind) {
  o.push('<g transform="translate(0,30)">');
  T(x0, 40, title, 'b');
  P(`M${x0} 70H${x0 + 26}`); T(x0 - 6, 75, 'HOT', 'net', 'end');
  lug(x0 + 30, 70);
  const xs = vals.map((_, i) => x0 + 10 + i * 46);
  xs.forEach(x => lug(x, 120));
  P(`M${x0 + 28} 73L${xs[0] + 2} 116`, 'w lever'); T(x0 + 38, 66, 'A', 'n');
  xs.forEach((x, i) => {
    T(x + 7, 138, 'A' + (i + 1), 'n');
    if (!i) { T(x, 156, '空', 'm', 'middle'); return; }
    if (kind === 'C') { P(`M${x} 124V170`); capV(x, 170); P(`M${x} 178V210`); }
    else { P(`M${x} 124V160`); resV(x, 160, 188); P(`M${x} 188V210`); }
    gnd(x, 210); T(x, 238, vals[i], 'v', 'middle');
  });
  o.push('</g>');
}
function output() {
  frame(640, 570, '輸出段', '共振、音量、音色、輸出孔');
  rotaryBank(60, '共振電容旋鈕', ['', '470p', '1n', '2.2n', '4.7n', '10n'], 'C');
  rotaryBank(350, '共振峰旋鈕', ['', '470k', '220k', '100k', '47k', '22k'], 'R');
  // 音量鍋＋防高音流失＋輸出孔
  const y = 330;
  T(60, y - 22, '音量鍋 500k A', 'b');
  P(`M60 ${y}H156`); T(54, y + 5, 'HOT', 'net', 'end');
  lug(160, y); T(150, y - 8, '3', 'n', 'end');
  P(`M160 ${y + 4}V${y + 16}`); resV(160, y + 16, y + 86); P(`M160 ${y + 86}V${y + 116}`);
  lug(160, y + 120); T(150, y + 125, '1', 'n', 'end'); P(`M160 ${y + 124}V${y + 136}`); gnd(160, y + 136);
  lug(214, y + 50); T(214, y + 72, '2', 'n', 'middle');
  P(`M210 ${y + 50}H167`); arrowL(167, y + 50);
  P(`M164 ${y}H290V${y + 14}`); dot(230, y);
  P(`M230 ${y}V${y + 22}`); capV(230, y + 22); P(`M230 ${y + 30}V${y + 50}`); T(240, y + 32, '1n', 'v');
  resV(290, y + 14, y + 40); P(`M290 ${y + 40}V${y + 50}`); T(300, y + 32, '150k', 'v');
  P(`M218 ${y + 50}H376`); dot(230, y + 50); dot(290, y + 50);
  T(200, y + 160, '1n＋150k 並聯：音量轉小時高音不流失', 'm');
  // 輸出孔
  o.push(`<rect class="box" x="384" y="${y + 30}" width="54" height="80" rx="4"/>`);
  T(411, y + 128, '輸出孔', 'b', 'middle');
  lug(380, y + 50); T(392, y + 55, '尖', 'c');
  lug(380, y + 90); T(392, y + 95, '套', 'c');
  P(`M376 ${y + 90}H356V${y + 106}`); gnd(356, y + 106);
  // 音色鍋
  const x = 500;
  T(x - 10, y - 22, '音色鍋 500k A', 'b');
  P(`M${x - 40} ${y}H${x - 4}`); T(x - 46, y + 5, 'HOT', 'net', 'end');
  lug(x, y); T(x - 10, y - 8, '3', 'n', 'end');
  P(`M${x} ${y + 4}V${y + 16}`); resV(x, y + 16, y + 86); P(`M${x} ${y + 86}V${y + 116}`);
  lug(x, y + 120); T(x + 10, y + 125, '1 空', 'n');
  lug(x + 54, y + 50); T(x + 54, y + 72, '2', 'n', 'middle'); P(`M${x + 50} ${y + 50}H${x + 7}`); arrowL(x + 7, y + 50);
  P(`M${x + 58} ${y + 50}H${x + 90}V${y + 70}`); capV(x + 90, y + 70); P(`M${x + 90} ${y + 78}V${y + 100}`); gnd(x + 90, y + 100);
  T(x + 100, y + 84, '22n', 'v');
  // 注意
  T(30, 548, '所有「地」都集中焊在音量鍋背面：拾音器裸線、琴橋地線、輸出孔套筒、電容電阻的接地端', 'm');
}

// ---------- 版面 ----------
const W = 1760, Hh = 1270;
G(20, 20, () => humbucker('琴頸雙線圈', { a: 'HOT', b: '串並撥桿 12', s5: 'HOT', s6: 'J1' }));
G(20, 432, single);
G(20, 764, () => humbucker('琴橋雙線圈', { a: '串並撥桿 42', b: null, s5: 'J2', s6: null }));
G(1100, 20, serSwitch);
G(1100, 502, output);
G(1100, 1100, () => {
  T(0, 0, '同名的點要接在一起', 'b');
  [['J1', '串並撥桿 11、21・頸開關 6・中開關 5'], ['J2', '串並撥桿 31、41・中開關 6・橋開關 5'],
   ['HOT', '頸開關 1、5・串並撥桿 23、43・兩個旋鈕的 A・音量鍋 3・音色鍋 3']].forEach(([k, v], i) => { T(0, 30 + i * 26, k, 'net'); T(50, 30 + i * 26, v, 't'); });
  T(0, 116, '圖上的撥桿位置：開、正相、串聯、旋鈕 1。焊前用三用電表確認撥桿方向。', 'm');
});
const svg = `<svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="HSH 萬能線路完整電路圖：三顆拾音器各自的模式旋鈕、相位撥桿與開關撥桿，串並撥桿，以及共振、音量、音色與輸出孔">${o.join('')}</svg>`;
const page = `<!DOCTYPE html>
<html lang="zh-Hant"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>HSH 萬能線路電路圖</title>
<meta name="description" content="電吉他 HSH 拾音器的純被動萬能線路完整電路圖，可以放大看或印出來照著焊。圖上有每顆拾音器的模式旋鈕、相位撥桿、開關撥桿、串並撥桿，以及共振電容、共振峰電阻、音量、音色和輸出孔，每個腳位都有編號。類似吉他改線圖、pickup wiring diagram。">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;600&display=swap" rel="stylesheet">
<style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#141517);--ink:light-dark(#111,#e9eaec);--mut:light-dark(#5b5d63,#a4a7ad);--acc:light-dark(#d9480f,#ff7a3d);--line:light-dark(#d5d7db,#34363b)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Geist,"PingFang TC","Noto Sans TC",system-ui,sans-serif;overflow-x:clip}
header,main{padding:28px max(4vw,16px) 0}
h1{font-size:clamp(32px,4vw,46px);line-height:1.05;margin:0 0 10px;font-weight:600}
header p{margin:0;max-width:70ch;color:var(--mut)}
.scroll{overflow-x:auto;border-block:1px solid var(--line);margin-top:24px}
svg{display:block;width:100%;min-width:1100px;height:auto;color:var(--ink);font-family:inherit}
.w{fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.thick{stroke-width:3}.lever{stroke-width:2.5}.arrow{marker-end:none}
.mech{stroke:var(--mut);stroke-width:1.5;stroke-dasharray:5 5;fill:none}
.lug{fill:var(--bg);stroke:currentColor;stroke-width:2}
.dot{fill:currentColor}
.box{fill:var(--bg);stroke:currentColor;stroke-width:2}
.frame{fill:none;stroke:var(--line);stroke-width:1.5}
text{fill:currentColor;font-size:14px}
.h{font-size:19px;font-weight:600}.b{font-weight:600}.m{fill:var(--mut);font-size:13px}
.n{font-size:13px;fill:var(--mut)}.c{font-size:14px;font-weight:600}.v{font-size:13px}
.net{fill:var(--acc);font-weight:600}
ul{max-width:78ch;padding-left:1.2em}li{margin:6px 0}
main{padding-bottom:40px}h2{font-size:22px;margin:28px 0 8px}
@page{size:A3 landscape;margin:8mm}@media print{header,main{display:none}.scroll{border:0;margin:0;overflow:visible}svg{min-width:0;width:100%;height:auto;max-height:277mm}}
</style></head><body>
<header><h1>HSH 萬能線路電路圖</h1>
<p>純被動：7 個撥桿、4 個旋轉開關、音量與音色。233 種不重複的拾音器接法，再乘上共振電容和共振峰各 6 段，共 8,388 種設定。橘色字是「接到同名的點」。</p></header>
<div class="scroll">${svg}</div>
<main>
<h2>怎麼看這張圖</h2>
<ul>
<li>空心圓是開關或電位器的焊腳，旁邊的灰色數字就是腳位編號，跟接線表一樣。實心圓點是線接在一起；線上有半圓拱起的地方是跨過去、沒有接。</li>
<li>虛線表示同一顆開關的兩組接點，會一起動。</li>
<li>撥桿都畫在「開、正相、串聯、旋鈕位置 1」。小撥桿撥上去時，接通的常常是下排的腳，每家方向不一樣；焊之前先用三用電表確認中間腳 2 在哪個方向會接通腳 1。</li>
<li>拾音器的線色用 Seymour Duncan 的色碼。其他品牌要對照原廠的色碼表：黑＝北線圈起點、紅＝北線圈終點、白＝南線圈起點、綠＝南線圈終點。</li>
<li>所有「地」都集中焊在音量鍋背面。</li>
</ul>
</main>
</body></html>`;
writeFileSync(new URL('./index.html', import.meta.url), page);
console.log('page bytes', page.length);
