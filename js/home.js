import { api, editTimeLeft, showDemoBanner, WishError } from "./data.js";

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
  e.currentTarget.disabled = true;
  try { await api.signIn(); } catch (err) { e.currentTarget.disabled = false; alert(err.message); }
};

// 2. Name → letter
$("form-name").onsubmit = (e) => {
  e.preventDefault();
  userName = $("in-name").value.trim();
  if (!userName) return;
  $("letter-name").textContent = userName;
  show("s-letter");
  const flake = $("flake"), letter = $("letter");
  flake.classList.remove("out"); flake.style.display = "";
  letter.classList.remove("show");
  setTimeout(() => flake.classList.add("out"), 1700);
  setTimeout(() => { flake.style.display = "none"; letter.classList.add("show"); }, 2250);
};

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
    setTimeout(() => (location.href = "tree.html"), 1700);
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
