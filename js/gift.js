(() => {
  const toastEl = document.getElementById('toast-notification');
  let timer;
  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.remove('opacity-0', '-translate-y-4');
    clearTimeout(timer);
    timer = setTimeout(() => toastEl.classList.add('opacity-0', '-translate-y-4'), 2800);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
    const t = document.createElement('textarea'); // cadangan untuk browser lama / http
    t.value = text; t.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(t); t.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    t.remove();
    return ok;
  }
  document.querySelectorAll('[data-copy]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const label = btn.querySelector('span');
      const ok = await copy(btn.dataset.copy);
      toast(ok ? `Nomor rekening ${btn.dataset.bank} disalin` : 'Gagal menyalin nomor rekening');
      if (ok && label) {
        label.textContent = 'Tersalin';
        setTimeout(() => { label.textContent = 'Salin No. Rekening'; }, 2000);
      }
    });
  });
})();
