import { describe, expect, it } from 'vitest';
import { isWorking, selectThreads } from './filters';
import type { PluginSidebarThread } from '@get-bb/plugin-sdk/app';
const row = (overrides: Partial<PluginSidebarThread> = {}) => ({ id: 'a', updatedAt: 1, runtimeStatus: 'idle', isUnread: false, isArchived: false, isHidden: false, hasPendingInteraction: false, activity: { workflows: 0, backgroundAgents: 0, backgroundCommands: 0, planMode: 0 }, ...overrides }) as PluginSidebarThread;
describe('live filters', () => {
  it('shows the twenty most recently updated visible chats across projects, including read and idle chats', () => {
    const threads = Array.from({ length: 24 }, (_, i) => row({ id: `chat-${i}`, updatedAt: i, projectId: i % 2 ? 'one' : 'two' }));
    threads.push(row({ id: 'hidden', updatedAt: 100, isHidden: true }), row({ id: 'archived', updatedAt: 99, isArchived: true }));
    expect(selectThreads(threads, 'recent').map(t => t.id)).toEqual(Array.from({ length: 20 }, (_, i) => `chat-${23 - i}`));
    expect(selectThreads(threads, 'recent', 5).map(t => t.id)).toEqual(['chat-23', 'chat-22', 'chat-21', 'chat-20', 'chat-19']);
    expect(threads[0].id).toBe('chat-0');
    expect(selectThreads(threads, null)).toHaveLength(24);
    expect(selectThreads(threads.map(t => ({ ...t, isUnread: true })), 'unread')).toHaveLength(24);
  });
  it('handles fewer than twenty chats and refreshes recency from current data', () => {
    expect(selectThreads([], 'recent')).toEqual([]);
    const older = row({ id: 'older', updatedAt: 1 });
    const newer = row({ id: 'newer', updatedAt: 2 });
    expect(selectThreads([older, newer], 'recent').map(t => t.id)).toEqual(['newer', 'older']);
    expect(selectThreads([{ ...older, updatedAt: 3 }, newer], 'recent').map(t => t.id)).toEqual(['older', 'newer']);
  });
  it('finds unread threads across projects without exposing hidden or archived rows', () => {
    expect(selectThreads([row({ id: 'old', isUnread: true }), row({ id: 'new', isUnread: true, updatedAt: 5 }), row({ isUnread: true, isHidden: true }), row({ isUnread: true, isArchived: true }), row()], 'unread').map(t => t.id)).toEqual(['new', 'old']);
  });
  it('includes execution and background work, excludes blocked or disconnected execution', () => {
    expect(isWorking(row({ runtimeStatus: 'active' }))).toBe(true);
    expect(isWorking(row({ activity: { workflows: 1, backgroundAgents: 0, backgroundCommands: 0, planMode: 0 } }))).toBe(true);
    for (const runtimeStatus of ['idle', 'waiting-for-host', 'provisioning', 'pending', 'error'] as const) expect(isWorking(row({ runtimeStatus }))).toBe(false);
    expect(isWorking(row({ runtimeStatus: 'active', hasPendingInteraction: true }))).toBe(false);
  });
});

it('shows pending interactions across projects and removes resolved, hidden and archived chats', () => {
  const pending = row({ id: 'pending', hasPendingInteraction: true });
  expect(selectThreads([pending, row(), row({ hasPendingInteraction: true, isHidden: true }), row({ hasPendingInteraction: true, isArchived: true })], 'confirmation').map(t => t.id)).toEqual(['pending']);
  expect(selectThreads([{ ...pending, hasPendingInteraction: false }], 'confirmation')).toEqual([]);
});
