// 音效和震動：每種都有聲音和震法、設定關掉就不響不震、聲音不會太大太長。node tools/test/fx.js
const fs = require('fs'), vm = require('vm'), A = require('assert'); process.chdir(__dirname + '/../..');
const mem = {}, buzz = [], notes = []; let t = 1000, C = null; const P = () => ({ setValueAtTime(v) { this.v = Math.max(this.v || 0, v); }, exponentialRampToValueAtTime(v) { A.ok(v > 0, '指數音量不能是 0'); this.v = Math.max(this.v || 0, v); } });
global.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = v }; global.Date = class extends Date { static now() { return t; } };
class Ctx { constructor() { C = this; this.state = 'suspended'; this.currentTime = 0; } resume() { this.state = 'running'; return Promise.resolve(); } suspend() { this.state = 'suspended'; return Promise.resolve(); } createGain() { return { gain: P(), connect(x) { return x; } }; } createOscillator() { const o = { frequency: P(), connect(x) { return x; }, start(a) { o.a = a; }, stop(b) { notes.push([o.frequency.v, o.a, b]); } }; return o; } }
global.window = { AudioContext: Ctx }; global.document = { hidden: false }; global.matchMedia = () => ({ matches: true }); Object.defineProperty(global, 'navigator', { value: { vibrate: v => buzz.push(v), audioSession: {} }, configurable: true });
vm.runInThisContext(fs.readFileSync('fx.js', 'utf8') + ';global.FX=FX'); A.ok(FX.can);
for (const k of Object.keys(FX.H)) { notes.length = buzz.length = 0; t += 500; FX.play(k); A.equal(buzz.length, 1, k); A.equal(notes.length > 0, k !== 'tap', k + '：點按只震不響'); A.ok([buzz[0]].flat().reduce((a, b) => a + b, 0) <= 160, k); for (const n of notes) A.ok(n[2] < 1 && n[0] < 7000, k); }
for (const k of Object.keys(FX.S)) A.ok(k in FX.H, k); A.equal(navigator.audioSession.type, 'ambient'); A.ok(FX.out.gain.value <= .35);
notes.length = 0; t += 500; FX.play('ok'); const n = notes.length; FX.play('party'); A.equal(notes.length, n, '同時兩個只響第一個');
FX.set('snd', false); notes.length = buzz.length = 0; t += 500; FX.play('in'); A.equal(notes.length, 0); A.equal(buzz.length, 1); FX.set('hap', false); t += 500; FX.play('in'); A.equal(buzz.length, 1); FX.set('snd', true); FX.set('hap', true);
notes.length = 0; t += 500; document.hidden = true; FX.play('in'); A.equal(notes.length, 0, '在背景不響');
// 數字鍵：每顆都有聲音、連按不漏、比別的音效輕
document.hidden = false; for (const k of ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '.', '+', 'del']) { notes.length = buzz.length = 0; FX.key(k); A.ok(notes.length, k); A.equal(buzz.length, 1, k); A.ok(notes.every(n => n[2] <= .25), k + ' 太長'); }
FX.set('snd', false); notes.length = 0; FX.key('5'); A.equal(notes.length, 0); FX.set('snd', true);
// 程式裡用到的種類都有定義
for (const f of fs.readdirSync('.').filter(f => /\.js$/.test(f))) for (const m of fs.readFileSync(f, 'utf8').matchAll(/FX\.play\(([^)]*)\)/g)) for (const k of m[1].matchAll(/'(\w+)'/g)) A.ok(k[1] in FX.H, f + ' ' + k[1]);
clearTimeout(FX.idle); console.log('ok 音效和震動');
