# 🎄 Christmas Wish Tree

Visitors sign in with Google, get a snowflake letter that unfolds into a Christmas greeting, and hang **one** wish on a tree.

- Everyone sees **names** on the tree, plus a 🎁 sealed wish on other people's ornaments
- Each visitor can read only **their own** wish
- Wishes can be edited for **10 minutes**, then they're sealed
- **You (the owner)** see every name and every wish, and can remove spam

## Files

```
index.html        sign in → name → snowflake letter → wish (→ edit for 10 min)
tree.html         the tree with ornaments
admin.html        "Santa's List": every wish (owner only)
css/style.css     all styling
js/config.js      ← your Supabase keys go here
js/data.js        talks to Supabase (or fake data in demo mode)
js/home.js        logic for index.html
js/tree.js        draws the tree
js/snow.js        falling snow
supabase/schema.sql   database + privacy rules
```

## Preview it first (demo mode)

While `js/config.js` still says `YOUR_...`, the site runs on fake data stored in your browser.

```bash
cd christmas-wish-tree
python -m http.server 8000
```
Open http://localhost:8000. (It has to run from a server like this, because double-clicking the HTML file won't load the scripts.)
Add `?admin=1` to any URL to preview the owner view, and use **Reset demo** in the purple bar to start over.

---

## Going live: about 30 minutes, once

### 1. Supabase project
1. Go to https://supabase.com → **New project** (Free plan). Pick a region near you (e.g. Mumbai).
2. Open **SQL Editor** → New query → paste all of `supabase/schema.sql`.
3. In that SQL, replace `YOUR_EMAIL@gmail.com` with **your** Gmail address (the account that should see all wishes). Then **Run**.
4. Go to **Project Settings → API** and copy the **Project URL** and the **anon public** key into `js/config.js`.
   (The anon key is meant to be public. The SQL rules are what keep wishes private.)

### 2. Google sign-in
1. Go to https://console.cloud.google.com → create a project (e.g. "Wish Tree").
2. **APIs & Services → OAuth consent screen**: choose External, fill in the app name and your email, then **Publish app** so anyone can sign in (not just test users).
3. **Credentials → Create credentials → OAuth client ID → Web application**
   - **Authorized redirect URI:** `https://YOUR-PROJECT-ID.supabase.co/auth/v1/callback`
     (you can copy it from Supabase → Authentication → Providers → Google)
4. Copy the **Client ID** and **Client secret** → Supabase → **Authentication → Providers → Google** → enable, paste them, save.

### 3. Put it online with Vercel
1. Push this folder to a new GitHub repo.
2. https://vercel.com → **Add New → Project** → import the repo → Framework: **Other** → Deploy. No build settings are needed.
3. Copy your site URL (e.g. `https://wish-tree.vercel.app`).
4. Back in Supabase → **Authentication → URL Configuration**:
   - **Site URL:** your Vercel URL
   - **Redirect URLs:** add `https://wish-tree.vercel.app/**` and `http://localhost:8000/**`

### 4. Test it
- Sign in with your own account → make a wish → **All wishes 🔑** should appear on the tree page.
- Ask a friend (or use a second Google account in incognito) → they should see your name with 🎁, not your wish.

## What's protected, and where

The rules live in the **database**, so nobody can get around them by poking at the page:

| Rule | Enforced by |
|---|---|
| One wish per Google account | primary key on `user_id` |
| Can't post as someone else, or fake the time | `wishes_guard` trigger |
| Edit only within 10 minutes | update policy |
| Others' wish text is never sent to visitors | `get_tree()` function + select policy |
| Only you see everything / can remove wishes | `is_admin()` (your email) |
| Signed-out people get nothing | access removed for `anon` |

To change the 10-minute window, edit `interval '10 minutes'` in the SQL **and** `EDIT_MINUTES` in `js/config.js`.
To change the letter text or signature, edit the `<article class="letter">` block in `index.html`.
