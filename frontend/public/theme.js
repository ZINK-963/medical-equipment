(() => {
  let mode = 'system';
  try {
    mode = localStorage.getItem('sina-theme') || 'system';
  } catch {
    mode = 'system';
  }
  const dark = mode === 'dark' || (mode === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.themeMode = mode;
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]').content = dark ? '#10111B' : '#F4F3F8';
})();
