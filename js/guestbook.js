(() => {
  const $ = id => document.getElementById(id);
  const form = $('gb-form'), list = $('gb-list'), state = $('gb-state'), more = $('gb-more'), btn = $('gb-submit');
  const db = window.createDb(), ID = window.APP_CONFIG.INVITATION_ID;
  const PAGE = 5, COOLDOWN = 30000, seen = new Set();
  let offset = 0, loading = false, sending = false, lastSent = 0, timer;
  try { lastSent = Number(localStorage.getItem('gb-last')) || 0; } catch (e) {}

  function toast(text) {
    const t = $('toast-notification');
    t.textContent = text;
    t.classList.remove('opacity-0', '-translate-y-4');
    clearTimeout(timer);
    timer = setTimeout(() => t.classList.add('opacity-0', '-translate-y-4'), 3500);
  }
  function note(text) { $('gb-note').textContent = text; toast(text); }
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    n.className = cls; n.textContent = text; // textContent: aman dari XSS
    return n;
  }
  function card(r) {
    const li = el('li', 'bg-blush-50/80 border border-taupe-500/20 rounded-2xl p-5 shadow-sm break-words [overflow-wrap:anywhere]', '');
    const when = new Date(r.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });
    li.append(
      el('p', 'font-serif text-lg font-semibold text-ink', r.name),
      el('p', 'text-[11px] text-taupe-600', `${r.attendance} · ${when} WIB`),
      el('p', 'mt-2 text-sm text-taupe-900 leading-relaxed whitespace-pre-line', r.message)
    );
    return li;
  }
  async function load() {
    if (loading) return;
    if (!db) { state.textContent = 'Buku tamu belum tersedia.'; return; }
    loading = true; more.disabled = true; state.textContent = 'Memuat ucapan…';
    try {
      const { data, error } = await db.from('guestbook')
        .select('id,name,message,attendance,created_at')
        .eq('invitation_id', ID).eq('is_approved', true)
        .order('created_at', { ascending: false }).order('id', { ascending: false })
        .range(offset, offset + PAGE); // ambil 1 ekstra untuk cek halaman berikutnya
      if (error) throw error;
      const rows = data.slice(0, PAGE);
      rows.filter(r => !seen.has(r.id)).forEach(r => { seen.add(r.id); list.append(card(r)); });
      offset += rows.length;
      more.textContent = 'Muat lebih banyak';
      more.classList.toggle('hidden', data.length <= PAGE);
      state.textContent = seen.size ? '' : 'Belum ada ucapan yang tampil. Kirimkan doa pertama Anda.';
    } catch (e) {
      console.warn(e);
      state.textContent = 'Ucapan gagal dimuat. Periksa koneksi Anda.';
      more.textContent = 'Coba lagi'; more.classList.remove('hidden');
    } finally { loading = false; more.disabled = false; }
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (sending) return;
    const name = form.elements.guest_name.value.trim();
    const message = form.elements.message.value.trim();
    const attendance = form.elements.attendance.value;
    if (!name || !message || !attendance) return note('Nama, ucapan, dan konfirmasi kehadiran wajib diisi.');
    if ([...name].length > 60 || [...message].length > 500) return note('Nama maksimal 60 dan ucapan maksimal 500 karakter.');
    if (form.elements.website.value) return; // honeypot bot
    if (Date.now() - lastSent < COOLDOWN) return note('Mohon tunggu 30 detik sebelum mengirim lagi.');
    if (!db) return note('Buku tamu belum tersedia.');
    sending = true; btn.disabled = true; btn.textContent = 'Mengirim…'; $('gb-note').textContent = '';
    try {
      // Tanpa .select(): baris baru belum disetujui sehingga tidak boleh dibaca pengunjung
      const { error } = await db.from('guestbook').insert({ invitation_id: ID, name, message, attendance });
      if (error) throw error;
      lastSent = Date.now();
      try { localStorage.setItem('gb-last', lastSent); } catch (x) {}
      form.reset();
      note('Terima kasih! Ucapan akan tampil setelah disetujui.');
    } catch (err) {
      console.warn(err);
      note((err.message || '').includes('duplicate_message') ? 'Ucapan yang sama sudah terkirim.' : 'Ucapan gagal terkirim. Silakan coba lagi.');
    } finally { sending = false; btn.disabled = false; btn.textContent = 'Kirim Ucapan'; }
  });

  more.addEventListener('click', load);
  load();
})();
