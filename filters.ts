import type { PluginSidebarThread } from '@get-bb/plugin-sdk/app';
export type Filter = 'recent' | 'unread' | 'working' | 'confirmation' | null;
export function isWorking(t: Pick<PluginSidebarThread, 'runtimeStatus' | 'hasPendingInteraction' | 'activity'>) {
  if (t.hasPendingInteraction) return false;
  return ['active', 'starting', 'stopping'].includes(t.runtimeStatus) ||
    t.activity.workflows > 0 || t.activity.backgroundAgents > 0 || t.activity.backgroundCommands > 0;
}
export function selectThreads(threads: readonly PluginSidebarThread[], filter: Filter, recentLimit: 5 | 20 = 20) {
  const rows = threads.filter(t => !t.isArchived && !t.isHidden &&
    (filter === 'unread' ? t.isUnread : filter === 'working' ? isWorking(t) : filter === 'confirmation' ? t.hasPendingInteraction : true))
    .sort((a, b) => b.updatedAt - a.updatedAt || a.id.localeCompare(b.id));
  return filter === 'recent' ? rows.slice(0, recentLimit) : rows;
}
