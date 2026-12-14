(() => {
  const config = window.PteroExtensionConfig?.serverResourceAlerts || {};
  const defaults = { cpu: 85, memory: 90, disk: 90 };
  const thresholds = { ...defaults, ...(config.thresholds || {}) };

  function checkResources() {
    document.querySelectorAll('[data-resource]').forEach((element) => {
      const resource = element.dataset.resource;
      const threshold = Number(thresholds[resource]);
      const value = Number.parseFloat(element.dataset.value || element.textContent);
      if (!Number.isFinite(value) || !Number.isFinite(threshold)) return;
      element.classList.toggle('ptero-resource-alert', value >= threshold);
      element.setAttribute('aria-label', `${resource} usage ${value}%`);
    });
  }

  checkResources();
  new MutationObserver(checkResources).observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
  });
})();
