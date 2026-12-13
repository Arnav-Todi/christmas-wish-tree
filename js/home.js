import { api, editTimeLeft, showDemoBanner, WishError } from "./data.js";
import { IN_APP, showOpenInBrowser } from "./inapp.js";

const $ = (id) => document.getElementById(id);
const show = (id) => {
  document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
  scrollTo({ top: 0 });
};

let userName = "";
let timerHandle = null;

showDemoBanner();
init().catch((e) => { console.error(e); $("s-loading").innerHTML = `<p class="error">Something went wrong: ${e.message}</p>`; });

async function init() {
  const user = await api.getUser();
  if (!user) return show("s-signin");

  const mine = await api.getMyWish();
  if (mine) {
    // Already wished: edit if still within the window, otherwise straight to the tree.
    if (editTimeLeft(mine.created_at) > 0) return openEdit(mine);
    location.replace("tree.html");
    return;
  }

  $("in-name").value = (user.name || "").split(" ")[0];
  show("s-name");
}

// 1. Sign in
$("btn-signin").onclick = async (e) => {
  if (IN_APP) { showOpenInBrowser(); return; }
  e.currentTarget.disabled = true;
  try { await api.signIn(); } catch (err) { e.currentTarget.disabled = false; alert(err.message); }
};

// 2. Name → snowflake → envelope → letter
$("form-name").onsubmit = (e) => {
  e.preventDefault();
  userName = $("in-name").value.trim();
  if (!userName) return;
  $("letter-name").textContent = userName;
  $("seal-initial").textContent = userName[0].toUpperCase();
  show("s-letter");
  const flake = $("flake"), env = $("envelope"), letter = $("letter");
  flake.classList.remove("out"); flake.style.display = "";
  env.className = "envelope"; letter.classList.remove("show"); $("env-hint").classList.remove("show");
  setTimeout(() => flake.classList.add("out"), 1700);
  setTimeout(() => {
    flake.style.display = "none";
    env.classList.add("show");
    $("env-hint").classList.add("show");
  }, 2250);
};

$("env-seal").onclick = () => {
  const env = $("envelope");
  env.classList.add("opened");
  $("env-hint").classList.remove("show");
  setTimeout(() => env.classList.add("gone"), 1500);
  setTimeout(() => {
    env.className = "envelope";
    $("letter").classList.add("show");
    writeLetter();
  }, 2150);
};

// Handwriting effect: letters appear one by one, as if written in ink.
let writing = null;
function writeLetter() {
  const blocks = [...document.querySelectorAll("#letter .ink")];
  const chars = [];
  for (const b of blocks) {
    if (!b.dataset.text) b.dataset.text = b.textContent;
    b.textContent = "";
    for (const ch of b.dataset.text) {
      const s = document.createElement("span");
      s.className = "ch"; s.textContent = ch;
      b.appendChild(s); chars.push(s);
    }
  }
  $("letter-cta").classList.remove("show");
  $("skip-hint").style.display = "";
  let i = 0;
  const finish = () => {
    clearInterval(writing); writing = null;
    chars.forEach((c) => c.classList.add("on"));
    $("letter-cta").classList.add("show");
    $("skip-hint").style.display = "none";
  };
  writing = setInterval(() => {
    for (let k = 0; k < 2 && i < chars.length; k++) chars[i++].classList.add("on");
    if (i >= chars.length) finish();
  }, 32);
  $("letter").onclick = (e) => { if (writing && !e.target.closest("button")) finish(); };
}

// 3. Letter → wish
$("btn-to-wish").onclick = () => { show("s-wish"); $("in-wish").focus(); };
$("in-wish").oninput = () => { $("wish-count").textContent = $("in-wish").value.length; };

// 4. Submit wish
$("form-wish").onsubmit = async (e) => {
  e.preventDefault();
  const wish = $("in-wish").value.trim();
  if (!wish) return;
  const btn = $("btn-hang");
  btn.disabled = true; $("wish-error").textContent = "";
  try {
    await api.createWish(userName, wish);
    const star = document.createElement("div");
    star.className = "fly-star"; star.textContent = "⭐";
    document.body.appendChild(star);
    setTimeout(() => (location.href = "tree.html?new=1"), 1400);
  } catch (err) {
    btn.disabled = false;
    if (err instanceof WishError && err.code === "exists") { location.href = "tree.html"; return; }
    $("wish-error").textContent = err.message || "Couldn't send your wish. Try again?";
  }
};

// 5. Edit within the window
function openEdit(mine) {
  $("ed-name").value = mine.name;
  $("ed-wish").value = mine.wish;
  show("s-edit");
  const tick = () => {
    const left = editTimeLeft(mine.created_at);
    if (left <= 0) {
      clearInterval(timerHandle);
      $("edit-timer").textContent = "🔒 Sealed — no more changes";
      $("form-edit").querySelectorAll("input, textarea, #btn-save").forEach((el) => (el.disabled = true));
      return;
    }
    const m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
    $("edit-timer").textContent = `⏳ ${m}:${String(s).padStart(2, "0")} left to edit`;
  };
  tick();
  timerHandle = setInterval(tick, 1000);
}

$("form-edit").onsubmit = async (e) => {
  e.preventDefault();
  const btn = $("btn-save");
  btn.disabled = true; $("edit-error").textContent = "";
  try {
    await api.updateWish($("ed-name").value.trim(), $("ed-wish").value.trim());
    btn.textContent = "Saved ✓";
    setTimeout(() => { btn.textContent = "Save changes"; btn.disabled = false; }, 1500);
  } catch (err) {
    $("edit-error").textContent = err.message;
    if (!(err instanceof WishError)) btn.disabled = false;
  }
};
