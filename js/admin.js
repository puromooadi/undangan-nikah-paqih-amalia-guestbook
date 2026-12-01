(() => {
  const $ = id => document.getElementById(id);
  const db = window.createDb(), ID = window.APP_CONFIG.INVITATION_ID, SIZE = 20;
  let page = 0, request = 0;
  const say = t => { $('msg').textContent = t; };
  if (!db) return say('Konfigurasi Supabase belum diisi (js/supabase-config.js) atau library gagal dimuat.');
  const table = () => db.from('guestbook');

  function showLogin(text = '') {
    request++; $('dash').hidden = true; $('login').hidden = false;
    $('rows').replaceChildren(); say(text);
  }
  async function enter(session) {
    if (!session) return showLogin();
    const { data, error } = await db.rpc('is_admin');
    if (error) return showLogin('Gagal memeriksa akses. Coba masuk lagi.');
    if (!data) { await db.auth.signOut(); return showLogin('Akun ini bukan admin.'); }
    $('login').hidden = true; $('dash').hidden = false; say('');
    refresh();
  }
  const refresh = () => { stats(); load(); };

  async function stats() {
    for (const [el, att] of [['s-all'], ['s-yes', 'Hadir'], ['s-no', 'Tidak Hadir'], ['s-maybe', 'Masih Ragu']]) {
      let q = table().select('id', { count: 'exact', head: true }).eq('invitation_id', ID);
      if (att) q = q.eq('attendance', att);
      const { count, error } = await q;
      $(el).textContent = error ? '!' : count;
    }
  }
  async function load() {
    const mine = ++request;
    say('Memuat data…');
    let q = table().select('*', { count: 'exact' }).eq('invitation_id', ID);
    const name = $('f-name').value.trim(), att = $('f-att').value, from = $('f-from').value, to = $('f-to').value;
    if (name) q = q.ilike('name', '%' + name.replace(/[\\%_]/g, '\\$&') + '%');
    if (att) q = q.eq('attendance', att);
    if (from) q = q.gte('created_at', from + 'T00:00:00+07:00');
    if (to) q = q.lt('created_at', new Date(Date.parse(to + 'T00:00:00+07:00') + 864e5).toISOString());
    const { data, count, error } = await q.order('created_at', { ascending: false }).order('id')
      .range(page * SIZE, page * SIZE + SIZE - 1);
    if (mine !== request) return;
    if (page > 0 && (error?.code === 'PGRST103' || data?.length === 0)) { page--; return load(); }
    if (error) { $('rows').replaceChildren(); return say('Data gagal dimuat. Tekan "Muat ulang".'); }
    $('rows').replaceChildren(...data.map(row));
    say(data.length ? '' : 'Tidak ada ucapan.');
    $('page').textContent = `Halaman ${page + 1} dari ${Math.max(1, Math.ceil(count / SIZE))}`;
    $('prev').disabled = page === 0;
    $('next').disabled = (page + 1) * SIZE >= count;
  }
  function row(r) {
    const tr = document.createElement('tr');
    const when = new Date(r.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });
    const cells = [['Nama', r.name], ['Ucapan', r.message], ['Kehadiran', r.attendance], ['Waktu', when], ['Status', r.is_approved ? 'Disetujui' : 'Menunggu'], ['Aksi', '']];
    for (const [label, text] of cells) {
      const td = document.createElement('td');
      td.dataset.label = label; td.textContent = text; tr.append(td);
    }
    const button = (text, fn) => {
      const b = document.createElement('button');
      b.textContent = text; b.onclick = () => fn(b); tr.lastChild.append(b);
    };
    button(r.is_approved ? 'Batalkan' : 'Setujui', b =>
      act(b, table().update({ is_approved: !r.is_approved }).eq('id', r.id), r.is_approved ? 'Persetujuan dibatalkan.' : 'Ucapan disetujui.'));
    button('Hapus', b => {
      const d = $('confirm');
      $('confirm-text').textContent = `Hapus permanen ucapan dari ${r.name}?`;
      d.returnValue = 'no';
      d.onclose = () => { if (d.returnValue === 'yes') act(b, table().delete().eq('id', r.id), 'Ucapan dihapus.'); };
      d.showModal();
    });
    return tr;
  }
  async function act(b, query, ok) {
    b.disabled = true;
    const { data, error } = await query.select('id'); // 0 baris = ditolak RLS / sudah terhapus
    if (error || !data.length) { b.disabled = false; return say('Tindakan gagal. Muat ulang atau masuk lagi.'); }
    await load(); stats(); say(ok);
  }

  $('login').onsubmit = async e => {
    e.preventDefault();
    const b = e.target.querySelector('button');
    b.disabled = true; say('Memeriksa…');
    const { data, error } = await db.auth.signInWithPassword({ email: $('email').value.trim(), password: $('password').value });
    b.disabled = false; $('password').value = '';
    if (error) return say('Login gagal. Periksa email, password, dan koneksi.');
    enter(data.session);
  };
  $('logout').onclick = async () => { await db.auth.signOut(); showLogin('Anda sudah keluar.'); };
  $('filters').onsubmit = e => { e.preventDefault(); page = 0; load(); };
  $('filters').onreset = () => setTimeout(() => { page = 0; load(); });
  $('refresh').onclick = refresh;
  $('prev').onclick = () => { page--; load(); };
  $('next').onclick = () => { page++; load(); };
  db.auth.onAuthStateChange(event => { if (event === 'SIGNED_OUT' && !$('dash').hidden) showLogin('Sesi berakhir.'); });
  db.auth.getSession().then(({ data }) => enter(data.session));
})();
