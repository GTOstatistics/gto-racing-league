(() => {
  const key = 'gto-layout-preview-appearance';
  const modes = ['system', 'light', 'dark'];
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  function read() {
    try { const mode = localStorage.getItem(key); return modes.includes(mode) ? mode : 'system'; }
    catch { return 'system'; }
  }
  let mode = read();
  const apply = () => {
    const theme = mode === 'system' ? (system.matches ? 'dark' : 'light') : mode;
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.appearance = mode;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#111111' : '#f5f5f5');
  };
  apply();
  system.addEventListener('change', () => { if (mode === 'system') apply(); });
  document.addEventListener('DOMContentLoaded', () => {
    const picker = document.querySelector('.appearance-picker');
    if (!picker) return;
    picker.querySelector('input[value="' + mode + '"]').checked = true;
    picker.addEventListener('change', event => {
      const chosen = event.target.value;
      if (!modes.includes(chosen)) return;
      mode = chosen;
      try { if (chosen === 'system') localStorage.removeItem(key); else localStorage.setItem(key, chosen); } catch {}
      apply();
    });
  });
})();
