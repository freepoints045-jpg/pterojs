(() => {
  const config = window.PteroExtensionConfig?.maintenanceBanner;
  if (!config?.message) return;

  const banner = document.createElement('aside');
  banner.className = 'ptero-maintenance-banner';
  banner.setAttribute('role', 'status');
  banner.textContent = config.message;
  const target = document.querySelector('main') || document.body;
  target.prepend(banner);
})();
