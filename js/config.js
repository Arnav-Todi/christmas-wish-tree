// ─────────────────────────────────────────────────────────────
//  Fill these in after creating your Supabase project.
//  While they still say "YOUR_...", the site runs in DEMO MODE
//  (fake data saved in your browser) so you can preview it.
// ─────────────────────────────────────────────────────────────

export const SUPABASE_URL = "https://qvvqklnjvdfurevibbdc.supabase.co";           // e.g. https://abcd1234.supabase.co
export const SUPABASE_ANON_KEY = "sb_publishable_QqIC6ybegaceShDrMqYrww_g2O8_two"; // Project Settings → API → anon public key

// How long visitors can edit their wish after posting.
// (The real limit is enforced in supabase/schema.sql — keep both the same.)
export const EDIT_MINUTES = 10;

export const DEMO_MODE =
  SUPABASE_URL.startsWith("YOUR_") || SUPABASE_ANON_KEY.startsWith("YOUR_");
