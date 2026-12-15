(() => {
  const hostId = 'ptero-version-changer';
  if (document.getElementById(hostId)) return;

  const versionsBySoftware = {
    Paper: ['1.21.4', '1.21.3', '1.20.6'],
    Purpur: ['1.21.4', '1.21.3', '1.20.6'],
    Fabric: ['1.21.4', '1.21.1', '1.20.6'],
    Vanilla: ['1.21.4', '1.21.3', '1.20.6'],
  };
  const host = document.createElement('div');
  host.id = hostId;
  host.className = 'ptero-extension-host ptero-version-changer';
  host.hidden = true;

  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.className = 'ptero-extension-launcher';
  launcher.textContent = 'Server version';
  launcher.setAttribute('aria-expanded', 'false');
  launcher.setAttribute('aria-controls', `${hostId}-panel`);

  const panel = document.createElement('section');
  panel.id = `${hostId}-panel`;
  panel.className = 'ptero-extension-panel';
  panel.setAttribute('aria-label', 'Change server software version');
  panel.hidden = true;

  const heading = document.createElement('h2');
  heading.textContent = 'Server version';
  const help = document.createElement('p');
  help.textContent = 'Choose a software build. Applying it requires a server-side adapter.';

  const form = document.createElement('form');
  form.className = 'ptero-extension-form';

  const softwareLabel = document.createElement('label');
  softwareLabel.textContent = 'Software';
  const software = document.createElement('select');
  software.name = 'software';
  Object.keys(versionsBySoftware).forEach((name) => {
    const option = document.createElement('option');
    option.value = name;
    option.textContent = name;
    software.append(option);
  });
  softwareLabel.append(software);

  const versionLabel = document.createElement('label');
  versionLabel.textContent = 'Version';
  const version = document.createElement('select');
  version.name = 'version';
  versionLabel.append(version);

  const status = document.createElement('p');
  status.className = 'ptero-extension-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.textContent = 'No server changes are made until a backend adapter is configured.';

  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'ptero-extension-primary';
  submit.textContent = 'Apply version';

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'ptero-extension-close';
  close.textContent = 'Close';
  close.addEventListener('click', () => {
    panel.hidden = true;
    launcher.setAttribute('aria-expanded', 'false');
    launcher.focus();
  });

  function updateVersions() {
    const selected = version.value;
    version.replaceChildren();
    versionsBySoftware[software.value].forEach((value) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      version.append(option);
    });
    if (versionsBySoftware[software.value].includes(selected)) version.value = selected;
  }

  function getServerId() {
    const match = window.location.pathname.match(/^\/server\/([^/]+)/);
    return match ? decodeURIComponent(match[1]) : null;
  }

  software.addEventListener('change', updateVersions);
  updateVersions();
  launcher.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    launcher.setAttribute('aria-expanded', String(!panel.hidden));
    if (!panel.hidden) software.focus();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const serverId = getServerId();
    const applyVersion = window.PteroExtensionConfig?.versionChanger?.applyVersion;
    if (!serverId) {
      status.textContent = 'Open a server page before choosing a version.';
      return;
    }
    if (typeof applyVersion !== 'function') {
      status.textContent = 'Backend adapter is not configured. No version was changed.';
      return;
    }

    submit.disabled = true;
    status.textContent = 'Submitting version change…';
    try {
      const result = await applyVersion({
        serverId,
        software: software.value,
        version: version.value,
        onProgress: (message) => {
          status.textContent = String(message);
        },
      });
      status.textContent =
        typeof result?.message === 'string'
          ? result.message
          : 'Backend request completed. Verify the server version before continuing.';
    } catch (error) {
      status.textContent = `Version change failed: ${error instanceof Error ? error.message : String(error)}`;
    } finally {
      submit.disabled = false;
    }
  });

  form.append(softwareLabel, versionLabel, submit);
  panel.append(heading, help, form, status, close);
  host.append(launcher, panel);
  document.body.append(host);

  let previousServerId = null;
  const syncRoute = () => {
    const serverId = getServerId();
    host.hidden = !serverId;
    if (serverId !== previousServerId) {
      previousServerId = serverId;
      panel.hidden = true;
      launcher.setAttribute('aria-expanded', 'false');
      status.textContent = serverId
        ? `Ready for server ${serverId}. Applying a change requires a backend adapter.`
        : 'No server changes are made until a backend adapter is configured.';
    }
  };

  syncRoute();
  window.addEventListener('popstate', syncRoute);
  new MutationObserver(syncRoute).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
})();
