import { useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import {
  definePluginApp, experimental_useSidebarThreads as useThreads, useBbContext, useBbNavigate,
  experimental_ThreadStatusGlyph as StatusGlyph, experimental_ThreadActionsContextMenu as ContextMenu,
  experimental_ThreadActionsMenu as ThreadMenu, ThreadTitle,
  type PluginSidebarThread,
} from '@get-bb/plugin-sdk/app';
import { mountFilterHost } from './dom';
import { selectThreads, type Filter } from './filters';
import './app.css';
let host: ReturnType<typeof mountFilterHost> | null = null;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const getHost = () => host;
const filterLabels = { recent: 'last', unread: 'unread', working: 'work', confirmation: 'na' };
const resultLabels = { recent: 'Последние активные чаты', unread: 'Непрочитанные чаты', working: 'Работающие чаты', confirmation: 'Чаты, требующие подтверждения' };
const emptyLabels = { recent: 'Пока нет чатов', unread: 'Всё прочитано', working: 'Сейчас нет работающих чатов', confirmation: 'Нет чатов, требующих подтверждения' };
function emit() { listeners.forEach(fn => fn()); }
function Row({ thread, project }: { thread: PluginSidebarThread; project: string }) {
  const { threadId } = useBbContext();
  const navigate = useBbNavigate();
  const target = { ...thread, environment: thread.environment?.id ? { id: thread.environment.id, path: thread.environment.path } : null };
  return <ContextMenu thread={target}>
    <div className="tf-row" data-active={thread.id === threadId}>
      <a href={thread.href} aria-current={thread.id === threadId ? 'page' : undefined}
        onClick={e => {
          if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault(); navigate.toThread(thread.id);
        }}>
        <StatusGlyph indicator={thread.indicator} rowStatus={null}/>
        <span className="tf-text"><span className="tf-title"><ThreadTitle threadId={thread.id}/></span><span className="tf-project">{project}</span></span>
      </a>
      <ThreadMenu thread={target} trigger={props => <button {...props} className="tf-menu" aria-label={`Действия: ${thread.displayTitle}`}><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg></button>}/>
    </div>
  </ContextMenu>;
}
const limitKey = 'thread-filters.recentLimit';
function Filters() {
  const target = useSyncExternalStore(subscribe, getHost);
  const { threads, projects, status } = useThreads();
  const [filter, setFilter] = useState<Filter>(null);
  const [recentLimit, setRecentLimit] = useState<5 | 20>(() => localStorage.getItem(limitKey) === '20' ? 20 : 5);
  useEffect(() => { target?.setActive(filter !== null && status === 'ready'); return () => target?.setActive(false); }, [target, filter, status]);
  if (!target) return null;
  const rows = selectThreads(threads, filter, recentLimit);
  return <>{createPortal(<div className="tf-root tf-fixed">
    <div className="tf-toolbar" role="group" aria-label="Фильтры чатов">
      {(['recent', 'unread', 'working', 'confirmation'] as const).map(value => <button key={value} type="button" aria-pressed={filter === value}
        disabled={status !== 'ready'} onClick={() => setFilter(filter === value ? null : value)}>
        {filterLabels[value]}<span className="tf-count">{status === 'ready' ? (value === 'recent' ? recentLimit : selectThreads(threads, value).length) : '…'}</span>
      </button>)}
    </div>
  </div>, target.toolbar)}{createPortal(<div className="tf-root tf-results">
    {filter && status === 'ready' && <div aria-label={resultLabels[filter]}>
      <div className="tf-caption"><span>Все проекты</span>
        {filter === 'recent' && <label>Лимит <select value={recentLimit} onChange={e => {
          const limit = e.target.value === '20' ? 20 : 5;
          setRecentLimit(limit);
          localStorage.setItem(limitKey, String(limit));
        }}><option value="5">5</option><option value="20">20</option></select></label>}
        <button onClick={() => setFilter(null)}>Сбросить</button></div>
      {rows.map(thread => <Row key={thread.id} thread={thread} project={projects.find(p => p.id === thread.projectId)?.name ?? 'Проект'}/>)}
      {!rows.length && <p className="tf-empty" role="status">{emptyLabels[filter]}</p>}
    </div>}
  </div>, target.node)}</>;
}
export default definePluginApp(app => {
  app.contentScripts.register({ id: 'filter-host', mount({ signal }) {
    const instance = mountFilterHost(document); host = instance; emit();
    const cleanup = () => { if (host === instance) { host = null; emit(); } instance.dispose(); };
    signal.addEventListener('abort', cleanup, { once: true });
    return () => { signal.removeEventListener('abort', cleanup); cleanup(); };
  } });
  app.slots.experimental_appOverlay({ id: 'filters', component: Filters });
});
