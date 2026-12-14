(() => {
  const links = window.PteroExtensionConfig?.footerLinks || [];
  const footer = document.querySelector('footer');
  if (!footer || !Array.isArray(links) || links.length === 0) return;

  const list = document.createElement('nav');
  list.className = 'ptero-footer-links';
  list.setAttribute('aria-label', 'Additional links');

  links.forEach((item) => {
    if (!item || typeof item.label !== 'string' || typeof item.url !== 'string') return;
    let url;
    try {
      url = new URL(item.url, window.location.origin);
    } catch {
      return;
    }
    if (!['http:', 'https:'].includes(url.protocol)) return;

    const anchor = document.createElement('a');
    anchor.href = url.href;
    anchor.textContent = item.label;
    anchor.rel = 'noopener noreferrer';
    anchor.target = '_blank';
    list.append(anchor);
  });

  if (list.childElementCount > 0) footer.append(list);
})();
