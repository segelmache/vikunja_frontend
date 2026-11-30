# Todunja (working title)

A lean, keyboard-first frontend for Vikunja. It is independent of `frontend/`
and only talks to the public `/api/v2`. Nothing in the Vikunja backend changes.

See `plans/todunja-frontend.md` (local, gitignored) for the roadmap. Status: Phase 2 in progress (responsive shell, day-grouped lists, Upcoming, labels).

## Develop

```bash
pnpm install
# Vikunja must run with service.publicurl set (e.g. http://localhost:3456/)
VIKUNJA_OPENAPI_INPUT=http://localhost:3456/api/v2/openapi.json pnpm generate:api
VIKUNJA_URL=http://localhost:3456 pnpm dev   # http://localhost:5174, /api is proxied
pnpm typecheck && pnpm test
```

`src/api/generated` is generated; never edit it by hand.

## Deploy

### Docker (same origin, recommended)

```bash
docker build -t todunja todunja/
docker run -p 8080:80 -e VIKUNJA_UPSTREAM=http://vikunja:3456 todunja
```

The image is nginx serving the build and proxying `/api/` to `VIKUNJA_UPSTREAM`
(default `http://vikunja:3456`). `deploy/docker-compose.example.yml` runs it next to Vikunja; set
Vikunja's `VIKUNJA_SERVICE_PUBLICURL` to the address people use for Todunja. Put TLS in front
(reverse proxy of your choice): the PWA install and the service worker need HTTPS outside localhost.

### Without Docker

Serve `dist/` and proxy `/api/` to Vikunja on the same origin: see `deploy/nginx.conf`.
For a separate origin set `VITE_API_URL` at build time and add the origin to
`cors.origins` in Vikunja's config.

## Layout

- `src/api`: generated client, HTTP/session handling, TanStack Query modules
- `src/domain`: the layer that maps Todunja concepts onto Vikunja primitives
- `src/features`: views and components
- `src/ui`: design tokens

## Quick add

Press `Q` anywhere. Syntax: `#project`, `@label`, `p1`..`p4`, and natural language dates and
repeats ("tomorrow 9am", "every week"). `G` then `I` / `T` / `U` jumps to Inbox / Today / Upcoming.
`src/domain/quickAdd/` is a copy of the parser in `frontend/src/modules/quickAddMagic/` (same licence).

## Conventions

- Tasks without a time are stored at 00:00 local time and shown as all-day.
- Descriptions are edited as plain text only when the HTML is simple (paragraphs and line breaks);
  anything richer is shown read-only until a rich editor lands.
- Repeats Vikunja cannot store (for example "every 3 months") are not supported.

## Layout

Three ranges: phone (up to 700px: bottom navigation, quick add and task detail as bottom sheets),
tablet (up to 1099px: narrower sidebar, task detail as an overlay) and desktop (sidebar, list and
detail side by side). `M` collapses the sidebar. Check all of them (390, 768, 1024, 1440px) before
finishing a change to the shell.

## Labels

Labels are coloured (`hex_color`), listed in the sidebar and Browse, and open a task list per label.
Quick add suggests labels after `@` and projects after `#` (Tab accepts).

## Dates

One date picker (`features/dates/`) is used by quick add and the task detail: free-text input,
quick choices, a scrolling month calendar with task dots, time and repeat. Changes apply with the
check mark; the quick choices apply at once. Dates can be typed in German; `domain/germanDates.ts`
rewrites phrases to the English ones the shared parser understands.

## Settings

`/settings` (sidebar header, Browse on phones) has Account, General, Reminders, Privacy, Two-factor
authentication, API tokens, CalDAV, Webhooks, Bot accounts, External accounts (only when the server has OpenID Connect), Sessions, Data and account, and, when the server offers more, "More settings". The fields of the general settings are not
hard-coded: `api/queries/settings.ts` reads `/api/v2/openapi.json` at runtime and
`domain/settingsSchema.ts` turns the `GET /user/settings/general` response into form fields
(boolean = switch, enum = select, integer/number, string, `*_time` = time input). Known fields
get a section, a translated label and a better widget (time zone, week start, project); a field
Vikunja adds later shows up under "More settings" with the description from the spec, no
frontend change needed. If the spec cannot be loaded, the known fields are used. Objects and
arrays have no generic editor, so those need a hand-built control. Flows (password, email,
2FA, API tokens, sessions) are built by hand; the token permission list comes from
`/tokens/routes`. Linking an external account sends the user to the provider and back to
`<host>/auth/openid/<provider key>`; the provider must allow that address as redirect URI (the page
shows it). Todunja itself has no OpenID login. Account deletion is requested here, but the confirmation link in the email
still opens Vikunja's own frontend. CalDAV clients use `<host>/dav/`, which `deploy/nginx.conf` proxies too.

## Display options

Every list view (Inbox, Today, projects, labels) has an "Anzeige" sheet: completed tasks, grouping
(date, none, priority, project, label), sort and order, and filters for date and priority. They are
stored per view in the user's `frontend_settings.todunja.views[<view>]` (merge patch, so views and
devices do not overwrite each other) and reset with "Zurücksetzen". Completed tasks are only
loaded for the last 14 days. Upcoming has no options: it is always by day.

## Sections and board

Sections are the buckets of a project's Kanban view (only where it is in manual mode). Lists show
them as headed groups (the default bucket without a heading); "Anzeige" switches a project to a
board. Tasks are dragged between sections/columns (Sortable; a short press on touch screens),
moved from the task detail, or created directly in a section. Moving a task into the view's done
bucket completes it, and out of it reopens it. Sections move up or down from their menu (the
default section stays first, the done section last).

## Order and subtasks

Projects default to the sort "Manuell": project tasks are loaded through the project's list view so
each carries its `position`, and dragging a task within a list stores a new position between its
new neighbours (`/tasks/{id}/position`). New tasks go to the end. The other sorts ignore positions,
and boards are not reorderable by hand yet.

Subtasks use Vikunja's `subtask`/`parenttask` relations. Lists indent a subtask under its parent
when both are in the same list, and show done/total on the parent. The detail panel lists subtasks,
adds new ones, and can unlink them (the task itself stays).

## Projects

"+" next to "Projekte" creates a project (name, colour, parent, favourite); the project header has a
favourite toggle and an edit dialog with archive and delete (trash, with undo). Archived projects
are restored from the "Archiv" list in Durchsuchen. Projects are updated with PUT (the full project
is sent), because `PATCH /projects/{id}` only takes JSON Patch. Projects are dragged in the project list
(Sortable, short press on touch): between two rows to reorder, onto the strip below a row to make a
project its child. A project cannot be dropped into itself or its own children. The Inbox cannot be archived or deleted.

## Labels and search

"+" next to "Etiketten" creates a label; the label view has an edit dialog (name, colour, delete;
duplicate names are refused). "Durchsuchen" has a search box: projects and labels are matched
client-side, tasks through the API's `q` search (open and done, 30 hits) after a short typing pause.

## Comments and reminders

The task detail lists comments (plain text in, sanitized HTML out; own comments can be deleted) and
reminders: a point in time, or relative to the due date (at due time, 10 min, 1 h, 1 day before).
Reminders are written through the task merge patch (the list is replaced as a whole). The Inbox is
fixed in the project list and cannot be dragged.

## Language

The UI is available in German and English (vue-i18n, `src/i18n/de.ts` is the source, `en.ts` has to
have the same keys, which the type and a test check). "Durchsuchen" has a language picker
(Automatisch / Deutsch / English); the choice is stored in `frontend_settings.todunja.locale` and
mirrored in `localStorage` so the first paint and the login page already use it. "Automatisch"
follows `navigator.language` (`de*` is German, everything else English). Dates, weekday names and
sorting use the active locale; pure formatters take an optional `locale` argument. Messages use
vue-i18n syntax: write a literal `@` as `{'@'}`. Quick add understands English and German phrases
whichever language the UI is in; only its hint texts are translated. Task titles, project, label
and section names are user data and never translated. Weeks start on Monday in both languages.

## Offline and install

Todunja is an installable PWA (`manifest.webmanifest`, own icons). `public/sw.js` keeps the app shell
available offline: pages network first with the cached shell as fallback, built files cache first,
and `/api` is never cached by the worker. It is registered in production builds only. The query
cache (tasks, projects, labels, comments, user) is persisted in `localStorage` for up to seven days,
so the last known data shows immediately and offline; it is removed on sign out and on a failed
token refresh. Changes made offline wait (TanStack Query pauses mutations) and are sent when the
connection returns, **as long as the tab stays open**; closing it drops them. A banner shows the
offline state. Try it with `pnpm build && pnpm preview` (port 4174, same proxy as dev).
