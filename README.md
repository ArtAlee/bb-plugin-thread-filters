# Thread Filters

Four filters above the BB sidebar: **last**, **unread**, **work**, and **na** (needs approval).

- Last shows the 5 or 20 most recently updated threads across all projects.
- Unread shows threads with unread messages.
- Work shows running threads, workflows, background agents, and commands. Threads waiting for user input are excluded.
- Needs approval shows threads waiting for user input or confirmation.

Archived and hidden threads are excluded. Click the selected filter again or Reset to return to the regular sidebar. The recent-thread limit is saved locally; the active filter is per window.

Requires BB >=0.49 and the built-in Thread list. Some interface labels are in Russian. The plugin uses the BB SDK for thread data and actions, and a DOM mount for the toolbar; changes to BB's sidebar structure may require a plugin update. No external service or account is required.

## Development

```sh
npm install
npm run check
npm test
bb plugin build
```
