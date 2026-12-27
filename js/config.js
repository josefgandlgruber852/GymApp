/* =========================================================
   LiftBook – Zentrale Konfiguration (Frontend)
   Hinweis: Supabase Project URL und der öffentliche
   "anon / publishable Key" dürfen laut Supabase im Frontend
   stehen. Der Datenschutz erfolgt strikt über Row Level
   Security (RLS) in PostgreSQL (auth.uid() = user_id).
   NIEMALS den "service_role" / "secret" Key hier eintragen!
   ========================================================= */

export const SUPABASE_CONFIG = {
  url: 'https://jluhakwvfxyvtyckciji.supabase.co',
  anonKey: 'sb_publishable_C0CKxJ-Usmbcabx2EfNimQ_2iJSaJ2H'
};
