import { api, editTimeLeft, showDemoBanner, escapeHtml } from "./data.js";
import { IS_XMAS } from "./xmas.js";
import { drawRoom } from "./room.js";

const $ = (id) => document.getElementById(id);

showDemoBanner();
main().catch((e) => { console.error(e); $("count").textContent = "Couldn't load the tree: " + e.message; });

async function main() {
  const user = await api.getUser();
  if (!user) { location.replace("index.html"); return; }

  const [rows, admin] = await Promise.all([api.getTree(), api.isAdmin()]);
  const items = rows.map((r) => ({ id: r.ornament_id, name: r.name, is_mine: r.is_mine, wish: r.wish, created_at: r.created_at }));
  const mine = items.find((o) => o.is_mine);

  $("who").innerHTML = `Signed in as <b>${escapeHtml(mine?.name || user.name || user.email)}</b>`;
  $("btn-admin").hidden = !admin;
  $("btn-make").hidden = !!mine;
  $("btn-mine").hidden = !mine;
  $("count").textContent = items.length === 1 ? "1 wish on the tree" : `${items.length} wishes on the tree`;
  if (IS_XMAS) {
    const b = document.createElement("div");
    b.className = "xmas-banner"; b.textContent = "Merry Christmas!";
    $("count").before(b);
    import("./fireworks.js").then((m) => m.startFireworks());
  }

  // Fonts first, so the names on the ornaments are drawn in the right typeface.
  await Promise.race([
    Promise.all([document.fonts.load('600 40px Fredoka'), document.fonts.load('700 40px "Mountains of Christmas"')]),
    new Promise((r) => setTimeout(r, 2000)),
  ]).catch(() => {});

  let tree = null;
  try {
    const { createTree, webglAvailable } = await import("./three-tree.js");
    if (!webglAvailable()) throw new Error("no webgl");
    tree = createTree($("stage"), items, {
      xmas: IS_XMAS,
      onPick: (item) => openModal(item, admin),
      onBaseY: (y) => drawRoom(y),
    });
  } catch (e) {
    console.warn("3D tree unavailable, showing a simple list instead", e);
    showFallback(items, admin);
  }

  $("btn-mine").onclick = () => {
    if (!mine) return;
    if (tree) tree.focus(mine.id).then(() => openModal(mine, admin));
    else openModal(mine, admin);
  };

  // Just posted? Fly the wish onto the tree.
  const params = new URLSearchParams(location.search);
  if (params.has("new") && mine && tree) {
    params.delete("new");
    history.replaceState(null, "", location.pathname + (params.toString() ? "?" + params : ""));
    setTimeout(() => tree.land(mine.id).then(() => toast("✨ Your wish is on the tree!")), 600);
  }
}

$("btn-signout").onclick = async () => { await api.signOut(); location.href = "index.html"; };

function toast(text) {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = text;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

// For very old devices without 3D graphics: a simple list of name tags.
function showFallback(items, admin) {
  $("stage").hidden = true; $("hint").hidden = true;
  const box = $("fallback");
  box.hidden = false;
  box.innerHTML = items.map((o, i) => `<button type="button" class="fallback-tag${o.is_mine ? " mine" : ""}" data-i="${i}">${o.is_mine ? "⭐ You" : "🎁 " + escapeHtml(o.name)}</button>`).join("");
  box.onclick = (e) => { const b = e.target.closest("[data-i]"); if (b) openModal(items[+b.dataset.i], admin); };
}

// ───────── Modal ─────────
function openModal(o, admin) {
  const card = $("modal-card");
  if (o.wish) {
    const canEdit = o.is_mine && editTimeLeft(o.created_at) > 0;
    card.innerHTML = `
      <div class="big">${o.is_mine ? "⭐" : "🔑"}</div>
      <h3>${o.is_mine ? "Your wish" : escapeHtml(o.name) + "'s wish"}</h3>
      <div class="wish-text">${escapeHtml(o.wish)}</div>
      ${admin && !o.is_mine ? `<p class="hint" style="color:#7a6450">Only you can see this, admin.</p>` : ""}
      <div class="row">
        ${canEdit ? `<a class="btn ghost" style="color:var(--ink);border-color:#ccb" href="index.html">Edit ✏️</a>` : ""}
        <button class="btn" type="button" data-close>Close</button>
      </div>`;
  } else {
    card.innerHTML = `
      <div class="big">🎁</div>
      <h3>${escapeHtml(o.name)}</h3>
      <p class="sealed">has hung a sealed wish on the tree.<br />Only ${escapeHtml(o.name)} and Santa know what it says.</p>
      <button class="btn" type="button" data-close>Close</button>`;
  }
  $("modal").classList.add("open");
  card.querySelector("[data-close]").focus();
}
$("modal").addEventListener("click", (e) => {
  if (e.target.id === "modal" || e.target.closest("[data-close]")) $("modal").classList.remove("open");
});
addEventListener("keydown", (e) => { if (e.key === "Escape") $("modal").classList.remove("open"); });
