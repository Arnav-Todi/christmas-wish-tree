// Data layer: talks to Supabase, or to a fake in-browser store in demo mode.
// Every page uses `api` from here, so the pages never care which one is active.
import { SUPABASE_URL, SUPABASE_ANON_KEY, DEMO_MODE, EDIT_MINUTES } from "./config.js";

export { DEMO_MODE, EDIT_MINUTES };

export class WishError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

/** Milliseconds left in the edit window (0 when locked). */
export function editTimeLeft(createdAt) {
  const end = new Date(createdAt).getTime() + EDIT_MINUTES * 60_000;
  return Math.max(0, end - Date.now());
}

// ───────────────────────── Supabase (real) ─────────────────────────
async function makeSupabaseApi() {
  const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
  const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  const currentUser = async () => (await sb.auth.getSession()).data.session?.user ?? null;

  return {
    async getUser() {
      const u = await currentUser();
      if (!u) return null;
      const m = u.user_metadata || {};
      return { id: u.id, email: u.email, name: m.full_name || m.name || "" };
    },

    async signIn() {
      const { error } = await sb.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: location.origin + location.pathname },
      });
      if (error) throw error;
    },

    async signOut() { await sb.auth.signOut(); },

    async getMyWish() {
      const u = await currentUser();
      if (!u) return null;
      const { data, error } = await sb
        .from("wishes").select("name, wish, created_at")
        .eq("user_id", u.id).maybeSingle();
      if (error) throw error;
      return data;
    },

    async createWish(name, wish) {
      const { error } = await sb.from("wishes").insert({ name, wish });
      if (error) {
        if (error.code === "23505") throw new WishError("exists", "You've already made your wish 🎄");
        throw error;
      }
    },

    async updateWish(name, wish) {
      const u = await currentUser();
      const { data, error } = await sb
        .from("wishes").update({ name, wish })
        .eq("user_id", u.id).select("user_id");
      if (error) throw error;
      // RLS silently matches 0 rows once the 10 minutes are over.
      if (!data || data.length === 0) throw new WishError("locked", "Your wish is sealed now — the 10 minutes are up.");
    },

    async getTree() {
      const { data, error } = await sb.rpc("get_tree");
      if (error) throw error;
      return data;
    },

    async isAdmin() {
      const { data, error } = await sb.rpc("is_admin");
      if (error) return false;
      return data === true;
    },

    async deleteWish(ornamentId) {
      const { data, error } = await sb.from("wishes").delete().eq("ornament_id", ornamentId).select("ornament_id");
      if (error) throw error;
      if (!data || data.length === 0) throw new WishError("forbidden", "Couldn't delete that wish.");
    },
  };
}

// ───────────────────────── Demo (fake) ─────────────────────────
function makeDemoApi() {
  const KEY = "wishtree_demo_v1";
  const ago = (min) => new Date(Date.now() - min * 60_000).toISOString();
  const seed = () => ({
    user: null,
    wishes: [
      { ornament_id: "d1", user_id: "u1", name: "Rahul",  wish: "I want to pass all my exams with good marks!", created_at: ago(900) },
      { ornament_id: "d2", user_id: "u2", name: "Priya",  wish: "A trip to the mountains with my family.",     created_at: ago(700) },
      { ornament_id: "d3", user_id: "u3", name: "Aisha",  wish: "That my grandma gets well soon ❤️",           created_at: ago(500) },
      { ornament_id: "d4", user_id: "u4", name: "Kabir",  wish: "Finally beat my friends at FIFA.",            created_at: ago(300) },
      { ornament_id: "d5", user_id: "u5", name: "Meera",  wish: "Learn to play the guitar this year.",         created_at: ago(120) },
      { ornament_id: "d6", user_id: "u6", name: "Dev",    wish: "A new phone 📱",                              created_at: ago(60)  },
    ],
  });
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { return seed(); } };
  const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  const demoAdmin = () => new URLSearchParams(location.search).has("admin") || sessionStorage.getItem("demo_admin") === "1";
  if (new URLSearchParams(location.search).has("admin")) sessionStorage.setItem("demo_admin", "1");

  return {
    async getUser() { return load().user; },
    async signIn() {
      const s = load();
      s.user = { id: "me", email: "demo@example.com", name: "Arnav" };
      save(s); location.reload();
    },
    async signOut() { const s = load(); s.user = null; save(s); sessionStorage.removeItem("demo_admin"); },
    async getMyWish() {
      const w = load().wishes.find((w) => w.user_id === "me");
      return w ? { name: w.name, wish: w.wish, created_at: w.created_at } : null;
    },
    async createWish(name, wish) {
      const s = load();
      if (s.wishes.some((w) => w.user_id === "me")) throw new WishError("exists", "You've already made your wish 🎄");
      s.wishes.push({ ornament_id: "mine", user_id: "me", name, wish, created_at: new Date().toISOString() });
      save(s);
    },
    async updateWish(name, wish) {
      const s = load();
      const w = s.wishes.find((w) => w.user_id === "me");
      if (!w || editTimeLeft(w.created_at) === 0) throw new WishError("locked", "Your wish is sealed now — the 10 minutes are up.");
      w.name = name; w.wish = wish; save(s);
    },
    async getTree() {
      const admin = demoAdmin();
      return load().wishes.map((w) => ({
        ornament_id: w.ornament_id,
        name: w.name,
        is_mine: w.user_id === "me",
        wish: w.user_id === "me" || admin ? w.wish : null,
        created_at: w.created_at,
      }));
    },
    async isAdmin() { return demoAdmin(); },
    async deleteWish(id) { const s = load(); s.wishes = s.wishes.filter((w) => w.ornament_id !== id); save(s); },
    resetDemo() { localStorage.removeItem(KEY); sessionStorage.removeItem("demo_admin"); },
  };
}

export const api = DEMO_MODE ? makeDemoApi() : await makeSupabaseApi();

/** Small banner so it's obvious when you're looking at fake data. */
export function showDemoBanner() {
  if (!DEMO_MODE) return;
  const b = document.createElement("div");
  b.className = "demo-banner";
  b.innerHTML = `Demo mode — fake data in your browser. Add your Supabase keys in <code>js/config.js</code> to go live.
    <button type="button" id="demo-reset">Reset demo</button>`;
  document.body.prepend(b);
  b.querySelector("#demo-reset").onclick = () => { api.resetDemo(); location.href = "index.html"; };
}

export function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
