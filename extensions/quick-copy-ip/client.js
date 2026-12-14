(() => {
  document.querySelectorAll('[data-server-address]').forEach((element) => {
    if (element.dataset.copyReady) return;
    element.dataset.copyReady = 'true';

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ptero-quick-copy';
    button.textContent = 'Copy address';
    button.addEventListener('click', async () => {
      const address = element.dataset.serverAddress || element.textContent.trim();
      await navigator.clipboard.writeText(address);
      button.textContent = 'Copied';
      window.setTimeout(() => {
        button.textContent = 'Copy address';
      }, 1500);
    });
    element.insertAdjacentElement('afterend', button);
  });
})();
