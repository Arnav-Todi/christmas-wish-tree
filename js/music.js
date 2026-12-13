// A soft music box that plays traditional carols, made with the Web Audio API
// (no audio files needed). Off by default; the 🔇/🔊 button remembers your choice.
const KEY = "wishtree_music";
const save = (v) => { try { localStorage.setItem(KEY, v ? "on" : "off"); } catch {} };
const saved = () => { try { return localStorage.getItem(KEY) === "on"; } catch { return false; } };

// Notes as [MIDI note, length in beats]. Both melodies are traditional and in the public domain.
const N = { C4: 60, D4: 62, E4: 64, F4: 65, Fs4: 66, G4: 67, A4: 69, B4: 71, C5: 72, D5: 74, E5: 76, F5: 77 };
const SONGS = [
  { // We Wish You a Merry Christmas (3/4)
    beat: 0.42,
    notes: [
      [N.D4, 1],
      [N.G4, 1], [N.G4, .5], [N.A4, .5], [N.G4, .5], [N.Fs4, .5],
      [N.E4, 1], [N.E4, 1], [N.E4, 1],
      [N.A4, 1], [N.A4, .5], [N.B4, .5], [N.A4, .5], [N.G4, .5],
      [N.Fs4, 1], [N.D4, 1], [N.D4, 1],
      [N.B4, 1], [N.B4, .5], [N.C5, .5], [N.B4, .5], [N.A4, .5],
      [N.G4, 1], [N.E4, 1], [N.D4, .5], [N.D4, .5],
      [N.E4, 1], [N.A4, 1], [N.Fs4, 1],
      [N.G4, 3],
    ],
  },
  { // Silent Night (6/8, counted in eighth notes)
    beat: 0.27,
    notes: [
      [N.G4, 3], [N.A4, 1], [N.G4, 2], [N.E4, 6],
      [N.G4, 3], [N.A4, 1], [N.G4, 2], [N.E4, 6],
      [N.D5, 4], [N.D5, 2], [N.B4, 6],
      [N.C5, 4], [N.C5, 2], [N.G4, 6],
      [N.A4, 4], [N.A4, 2], [N.C5, 3], [N.B4, 1], [N.A4, 2],
      [N.G4, 3], [N.A4, 1], [N.G4, 2], [N.E4, 6],
      [N.A4, 4], [N.A4, 2], [N.C5, 3], [N.B4, 1], [N.A4, 2],
      [N.G4, 3], [N.A4, 1], [N.G4, 2], [N.E4, 6],
      [N.D5, 4], [N.D5, 2], [N.F5, 3], [N.D5, 1], [N.B4, 2],
      [N.C5, 6], [N.E5, 6],
      [N.C5, 2], [N.G4, 2], [N.E4, 2], [N.G4, 3], [N.F4, 1], [N.D4, 2],
      [N.C4, 12],
    ],
  },
];

let ctx = null, master = null, timer = null, songIndex = 0, playing = false;
const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);

function pluck(m, t, len) {
  const f = freq(m + 12);                     // up an octave: music boxes are bright
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.22, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0008, t + Math.max(1.2, len * 2.2));
  g.connect(master);
  // a sine tone plus quiet bell-like overtones
  for (const [mult, amp] of [[1, 1], [2.0, 0.18], [4.07, 0.08], [6.2, 0.03]]) {
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.type = "sine"; o.frequency.value = f * mult; og.gain.value = amp;
    o.connect(og); og.connect(g);
    o.start(t); o.stop(t + Math.max(1.3, len * 2.3));
  }
}

function playSong() {
  if (!playing) return;
  const song = SONGS[songIndex % SONGS.length];
  let t = ctx.currentTime + 0.15;
  for (const [m, beats] of song.notes) { pluck(m, t, beats * song.beat); t += beats * song.beat; }
  songIndex++;
  const total = (t - ctx.currentTime) * 1000;
  timer = setTimeout(playSong, total + 1800);     // short pause between carols
}

function start() {
  if (playing) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.0001;
  // gentle echo for a "room" feel
  const delay = ctx.createDelay(), fb = ctx.createGain(), wet = ctx.createGain();
  delay.delayTime.value = 0.28; fb.gain.value = 0.28; wet.gain.value = 0.35;
  master.connect(ctx.destination);
  master.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(ctx.destination);
  master.gain.exponentialRampToValueAtTime(0.7, ctx.currentTime + 1.2);
  playing = true;
  playSong();
}

function stop() {
  playing = false;
  clearTimeout(timer);
  if (ctx) { const c = ctx; master.gain.setTargetAtTime(0.0001, c.currentTime, 0.15); setTimeout(() => c.close(), 600); }
  ctx = null;
}

// ── Button ──
const btn = document.createElement("button");
btn.type = "button";
btn.className = "music-btn";
document.body.appendChild(btn);
const render = (on) => {
  btn.textContent = on ? "🔊" : "🔇";
  btn.setAttribute("aria-label", on ? "Turn music off" : "Turn music on");
  btn.title = on ? "Music on" : "Play Christmas music";
  btn.classList.toggle("on", on);
};
let wanted = saved();
render(wanted);
btn.onclick = () => {
  wanted = !wanted; save(wanted); render(wanted);
  wanted ? start() : stop();
};
// Browsers only allow sound after a tap/click, so resume on the first interaction.
if (wanted) {
  const resume = (e) => { if (e.target === btn) return; if (wanted) start(); removeEventListener("pointerdown", resume); removeEventListener("keydown", resume); };
  addEventListener("pointerdown", resume);
  addEventListener("keydown", resume);
}
