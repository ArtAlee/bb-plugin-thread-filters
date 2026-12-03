// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { mountFilterHost } from './dom';
it('mounts above the original list, survives replacement, and restores on disposal', async () => {
  document.body.innerHTML = '<div data-sidebar="content"><div data-bb-plugin="thread-list" data-bb-plugin-root><section id="original">Folders and threads</section></div></div>';
  const host = mountFilterHost(document);
  const root = document.querySelector<HTMLElement>('[data-bb-plugin="thread-list"]')!;
  expect(root.firstChild).toBe(host.node);
  const content = root.parentElement!;
  expect(content.previousSibling).toBe(host.toolbar);
  expect(content.contains(host.toolbar)).toBe(false);
  host.setActive(true);
  expect(root.hasAttribute('data-thread-filters-active')).toBe(true);
  root.replaceWith(root.cloneNode(false));
  await new Promise(resolve => setTimeout(resolve, 0));
  const next = document.querySelector<HTMLElement>('[data-bb-plugin="thread-list"]')!;
  expect(next.firstChild).toBe(host.node);
  expect(root.hasAttribute('data-thread-filters-active')).toBe(false);
  host.setActive(false);
  expect(next.hasAttribute('data-thread-filters-active')).toBe(false);
  host.setActive(true);
  host.dispose(); host.dispose();
  expect(next.hasAttribute('data-thread-filters-active')).toBe(false);
  expect(document.querySelector('[data-thread-filters-host]')).toBeNull();
  expect(document.querySelector('[data-thread-filters-toolbar]')).toBeNull();
  expect(document.head.querySelector('style')).toBeNull();
});
