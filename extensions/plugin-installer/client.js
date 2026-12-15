(() => {
  const hostId = 'ptero-plugin-installer';
  if (document.getElementById(hostId)) return;

  const plugins = [
    { id: 'geyser', name: 'Geyser', targets: 'Paper · Spigot', description: 'Cross-play bridge for Bedrock Edition.' },
    { id: 'floodgate', name: 'Floodgate', targets: 'Paper · Spigot', description: 'Authentication companion for Geyser.' },
    { id: 'tab', name: 'TAB', targets: 'Paper · Spigot', description: 'Customizable tab list and nametags.' },
    { id: 'minimotd', name: 'MiniMOTD', targets: 'Paper · Spigot', description: 'Custom server-list MOTD and icon rotation.' },
    { id: 'shopguiplus', name: 'ShopGUIPlus', targets: 'Paper · Spigot', description: 'GUI-based in-game shop management.' },
  ];

  const host = document.createElement('div');
  host.id = hostId;
  host.className = 'ptero-extension-host ptero-plugin-installer';
  host.hidden = true;

  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.className = 'ptero-extension-launcher';
  launcher.textContent = 'Plugins';
  launcher.setAttribute('aria-expanded', 'false');
  launcher.setAttribute('aria-controls', `${hostId}-panel`);

  const panel = document.createElement('section');
  panel.id = `${hostId}-panel`;
  panel.className = 'ptero-extension-panel';
  panel.setAttribute('aria-label', 'Browse server plugins');
  panel.hidden = true;

  const heading = document.createElement('h2');
  heading.textContent = 'Plugin library';
  const help = document.createElement('p');
  help.textContent = 'Search curated examples. Installs and updates require a trusted server adapter.';

  const searchLabel = document.createElement('label');
  searchLabel.className = 'ptero-plugin-search';
  searchLabel.textContent = 'Search plugins';
  const search = document.createElement('input');
  search.type = 'search';
  search.placeholder = 'Search by name or server type';
  search.autocomplete = 'off';
  searchLabel.append(search);

  const list = document.createElement('div');
  list.className = 'ptero-plugin-list';
  list.setAttribute('aria-live', 'polite');

  const status = document.createElement('p');
  status.className = 'ptero-extension-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.textContent = 'No plugin files are changed until a backend adapter is configured.';

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'ptero-extension-close';
  close.textContent = 'Close';
  close.addEventListener('click', () => {
    panel.hidden = true;
    launcher.setAttribute('aria-expanded', 'false');
    launcher.focus();
  });

  function getServerId() {
    const match = window.location.pathname.match(/^\/server\/([^/]+)/);
    return match ? decodeURIComponent(match[1]) : null;
  }

  async function runAction(plugin, action, button) {
    const serverId = getServerId();
    const adapter = window.PteroExtensionConfig?.pluginInstaller?.[action];
    if (!serverId) {
      status.textContent = 'Open a server page before managing plugins.';
      return;
    }
    if (typeof adapter !== 'function') {
      status.textContent = 'Backend adapter is not configured. No plugin files were changed.';
      return;
    }

    button.disabled = true;
    status.textContent = `${action === 'install' ? 'Installing' : 'Updating'} ${plugin.name}…`;
    try {
      const result = await adapter({
        serverId,
        pluginId: plugin.id,
        pluginName: plugin.name,
        onProgress: (message) => {
          status.textContent = String(message);
        },
      });
      status.textContent =
        typeof result?.message === 'string'
          ? result.message
          : `Backend request completed for ${plugin.name}. Verify the plugin in the server file manager.`;
    } catch (error) {
      status.textContent = `${action === 'install' ? 'Install' : 'Update'} failed for ${plugin.name}: ${
        error instanceof Error ? error.message : String(error)
      }`;
    } finally {
      button.disabled = false;
    }
  }

  function renderPlugins() {
    const query = search.value.trim().toLowerCase();
    const matches = plugins.filter((plugin) =>
      `${plugin.name} ${plugin.targets} ${plugin.description}`.toLowerCase().includes(query)
    );
    list.replaceChildren();

    if (matches.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'ptero-plugin-empty';
      empty.textContent = 'No matching plugins.';
      list.append(empty);
      return;
    }

    matches.forEach((plugin) => {
      const card = document.createElement('article');
      card.className = 'ptero-plugin-card';
      const title = document.createElement('h3');
      title.textContent = plugin.name;
      const targets = document.createElement('p');
      targets.className = 'ptero-plugin-targets';
      targets.textContent = plugin.targets;
      const description = document.createElement('p');
      description.textContent = plugin.description;
      const actions = document.createElement('div');
      actions.className = 'ptero-plugin-actions';

      [['install', 'Install'], ['update', 'Update']].forEach(([action, label]) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = action === 'install' ? 'ptero-extension-primary' : 'ptero-extension-close';
        button.textContent = label;
        button.addEventListener('click', () => runAction(plugin, action, button));
        actions.append(button);
      });

      card.append(title, targets, description, actions);
      list.append(card);
    });
  }

  search.addEventListener('input', renderPlugins);
  launcher.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    launcher.setAttribute('aria-expanded', String(!panel.hidden));
    if (!panel.hidden) search.focus();
  });

  panel.append(heading, help, searchLabel, list, status, close);
  host.append(launcher, panel);
  document.body.append(host);
  renderPlugins();

  let previousServerId = null;
  const syncRoute = () => {
    const serverId = getServerId();
    host.hidden = !serverId;
    if (serverId !== previousServerId) {
      previousServerId = serverId;
      panel.hidden = true;
      launcher.setAttribute('aria-expanded', 'false');
      status.textContent = serverId
        ? `Ready for server ${serverId}. Installing or updating requires a backend adapter.`
        : 'No plugin files are changed until a backend adapter is configured.';
    }
  };

  syncRoute();
  window.addEventListener('popstate', syncRoute);
  new MutationObserver(syncRoute).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
})();
