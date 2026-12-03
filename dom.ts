/** Only the mount depends on BB's DOM. Thread data and actions use the public SDK. */
export function mountFilterHost(doc: Document) {
  const node = doc.createElement('div');
  node.dataset.bbPlugin = 'thread-filters';
  node.dataset.bbPluginRoot = '';
  node.dataset.threadFiltersHost = '';
  const toolbar = doc.createElement('div');
  toolbar.dataset.bbPlugin = 'thread-filters';
  toolbar.dataset.bbPluginRoot = '';
  toolbar.dataset.threadFiltersToolbar = '';
  toolbar.style.flexShrink = '0';
  const style = doc.createElement('style');
  style.textContent = '[data-thread-filters-active] > :not([data-thread-filters-host]):not([data-thread-filters-toolbar]) { display: none !important; }';
  doc.head.append(style);
  let root: HTMLElement | null = null;
  let active = false;
  let disposed = false;
  let queued = false;
  function refresh() {
    queued = false;
    if (disposed) return;
    const next = doc.querySelector<HTMLElement>('[data-bb-plugin="thread-list"][data-bb-plugin-root]');
    if (root !== next) { root?.removeAttribute('data-thread-filters-active'); root = next; }
    if (root) {
      const content = root.closest<HTMLElement>('[data-sidebar="content"]');
      if (content?.parentElement) {
        if (toolbar.parentElement !== content.parentElement || toolbar.nextSibling !== content) content.before(toolbar);
      } else if (root.firstChild !== toolbar) root.prepend(toolbar);
      if (node.parentElement !== root || (toolbar.parentElement === root ? toolbar.nextSibling !== node : root.firstChild !== node)) {
        if (toolbar.parentElement === root) toolbar.after(node); else root.prepend(node);
      }
      root.toggleAttribute('data-thread-filters-active', active);
    } else { node.remove(); toolbar.remove(); }
  }
  const observer = new MutationObserver(records => {
    if (!queued && records.some(r => !node.contains(r.target) && !toolbar.contains(r.target))) {
      queued = true; queueMicrotask(refresh);
    }
  });
  observer.observe(doc.body, { childList: true, subtree: true });
  refresh();
  return {
    node, toolbar,
    setActive(value: boolean) { active = value; refresh(); },
    dispose() {
      if (disposed) return;
      disposed = true; observer.disconnect();
      root?.removeAttribute('data-thread-filters-active'); node.remove(); toolbar.remove(); style.remove();
    },
  };
}
