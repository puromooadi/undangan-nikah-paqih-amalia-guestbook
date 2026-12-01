// Isi tiga nilai ini. JANGAN pernah memakai secret / service_role key.
window.APP_CONFIG = {
  SUPABASE_URL: 'https://gyoaztqymnsyklxnnpov.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_H4tNyvGKWU7o23iitwAp7A_9_aKgzxZ',
  INVITATION_ID: '7c1e4b2a-9d35-4f6b-a8c1-2e5f90d3b714' // UUID undangan ini
};
window.createDb = function () {
  const c = window.APP_CONFIG;
  if (!window.supabase || (c.SUPABASE_URL + c.SUPABASE_ANON_KEY).includes('GANTI')) return null;
  return window.supabase.createClient(c.SUPABASE_URL, c.SUPABASE_ANON_KEY);
};

