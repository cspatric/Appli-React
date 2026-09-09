# Appli — the frontend

React 19 + TypeScript + Vite. The interface for Appli, a résumé generator whose
API lives in its own repository.

```bash
npm install
npm run dev        # http://localhost:5173, proxying the API to :5000
npm test           # no browser needed
npm run build      # dist/, which the API serves at /
```

**It needs the API running on :5000.** The dev server proxies `/api`, `/auth`
and `/openapi.json` there rather than talking cross-origin, and that is not a
convenience: the session is an `HttpOnly` cookie and the CSRF token is read from
a second cookie by JavaScript, so through the proxy the browser sees one origin
and both behave exactly as they will in production. Pointing `fetch` straight at
`:5000` would mean CORS, credentialed requests and a cookie story that differs
from the deployed one.

Clone the API beside this repository and run it from there:

```bash
.venv/bin/flask --app wsgi run        # from the API repository's root
```

This used to be a `frontend/` directory inside that repository. It is its own
repository now, which is why the API is a sibling to clone rather than a folder
to step out of.

## The types come from the API

`src/api/schema.d.ts` is generated from the server's `/openapi.json`, which is
itself generated from the Pydantic models that validate the requests. The types
this compiles against and the rules the backend enforces are the same
declaration, two generations removed — rename a field on the server and
`npm run build` fails here, rather than a page failing in front of somebody.

```bash
npm run types      # regenerates it against a running API
```

Nothing in `src/` declares an API shape of its own. Where a field comes back
optional, that is the contract saying it may be absent, and the code handles it
instead of asserting it away.

## Why the dev server proxies instead of calling :5000 directly

The session is an `HttpOnly`, `SameSite=Lax` cookie and the CSRF token is read
from a second cookie by JavaScript. Behind the proxy the browser sees one origin,
so both behave exactly as they will in production, where Flask serves this build
itself. Pointing `fetch` straight at the API would mean CORS, credentialed
requests, and a cookie story that differs from the deployed one — the kind of
difference that only surfaces after a deploy.

## The URL says which page, and whether it reads or writes

Routing is the URL hash rather than a router library. A route is a section, a
mode, and — while something is being edited — which block of it:

```
#/sobre-mim                      the profile, read
#/sobre-mim/edit/experience      the popup over that one block
#/roadmap                        what is learned and what is next
#/roadmap/edit                   its popup (one block, so `/edit` means it)
#/gerar                          the generator
#/planos                         plans, balance and extract
#/conta                          the account, and how to close it
```

The `index` / `edit` split mirrors the one the API already makes between
`GET /api/profile` and `PUT /api/profile/{section}`, and the block named last is
the section that request will carry. So a popup has a URL: a link opens it and
the back button closes it.

`/edit` naming a block the section does not own resolves to the page itself, as
does a bare `/edit` on a section with more than one block — a popup over nothing
is worse than no popup. `#/habilidades` still arrives and lands on `#/roadmap`,
which replaced it.

The postings already answered had a section of their own once. They do not any
more: they are read on the generator's first screen, which is where somebody
actually is when the question "did I already apply to this one" comes up.
`#/vagas` now resolves to the profile, like any other hash that names nothing.

Two sections are deliberately absent from the sidebar. Plans live behind the
balance in the top bar — and behind the `+` next to it — because the moment they
matter is the moment somebody looks at what is left; the account lives behind
whoever is signed in, at the foot of the sidebar, because that is the thing on
screen that already means "me".

The top bar carries the count with buying on its left and signing out on its
right, and that is the only "Sair" in the interface. It has no link to `/docs`:
this row is read by somebody *using* the application, and the API reference is
for somebody *calling* it — still served at `/docs`, `/redoc` and
`/openapi.json` for the second one.

## Reading and editing are different pages

The profile page has no input on it. It is the material every generated resume
is checked against, so it is safe to leave open, and each block carries its own
`Editar` that opens a popup over it — the person who came to fix one period does
not want a form for the whole profile.

Each popup saves its own block, because the API takes one section per request. A
save closes it and the page behind re-reads what was written; a failed save
keeps it open with the reason the server gave. Closing on top of an unsaved edit
asks first.

## Generating: three screens, in order of cost

**The first screen is the layout.** Every model the server offers, each as a
card that selects on one click and carries a `Ver` button of its own — that one
opens the layout as a *real PDF*, built from the profile's own records by the
same renderer and compiler as the finished article, so a preview cannot drift
away from what generating would produce. Under the layouts sit the postings
already answered, the same list the Vagas section shows, because this is where
somebody arrives asking whether they already applied to this one. A button
below the grid moves on, and it stays disabled until a layout is chosen.

If the catalogue cannot be loaded, the page says so and offers to try again. An
empty grid under a heading that promises models looks exactly like a deployment
that has none, and that is the one state this screen must never sit in quietly.

**The second screen asks for the link, and nothing else.** One field. Not a link
*and* a textarea, because two ways of saying the same thing makes somebody choose
between them before they have done anything, and the link is the one they already
have — it is the tab they are reading. The server opens it with headless Chromium
and a cheap model copies the advert out of the page.

That step refuses more than it accepts, and it is meant to. A browser pointed at
a URL comes back just as confidently from a list of eighty vacancies, a login
wall, a cookie notice or a 404, so the classifier behind it fails *closed* and a
refusal arrives as the sentence naming what the page actually was — "esta página
lista 32 vagas abertas da Acme, não uma delas". The offer under a refusal is the
paste box, never a retry button: the server has already decided about that page
and will decide the same way again. The full argument, including the three
separate refusals, is in
[`app/application/import_posting.py`](../app/application/import_posting.py).

**Pasting is still there and deliberately not first** — one line under the field,
`ou colar o texto da vaga`. Boards sit behind logins, captchas and Cloudflare, and
a page that only took links would dead-end on a vacancy somebody is looking
straight at. A deployment with no browser skips this screen altogether rather
than offering a field that cannot work; `link_import_available` on the profile is
what it asks.

**The third screen is the advert**, with the text on the left and what a small
model made of it on the right — the role, the pay, and a match score out of ten
against the profile in the database.

The text arrives filled in when it came from a link, and it stays editable. That
is not politeness: it was extracted from a page nobody here controls, and a wrong
extraction should be fixable rather than final. Above it sits where it came from
— the role, the company and the address that was *actually* opened, which is not
always the one that was typed, because a shortener redirects.

That reading is what unlocks the button. It exists so somebody can judge the
vacancy *before* paying to answer it, and a button that spent the credit first
would make the reading pointless. Editing the posting after a reading arrives
clears it and re-locks the button: a match score for the previous advert is
worse than no score at all.

The reading is asked for on a 1.5s debounce, never twice for the same text, and
never at all for a posting reopened from a past generation — that one was read
once and its answer is stored, so the panel adopts it instead of buying a second
opinion. A deployment with no small model configured says so in the panel and
leaves the button unlocked, because waiting there would mean waiting forever.

The chosen layout lives in component state rather than in the URL: it is a step
in a flow, not a place, and "the picker with modern selected" is not a link
anybody would send.

## The finished resume, read on the page

The pages are drawn here rather than handed to the browser. An `<iframe>` of a
PDF is the browser's own viewer — a dark stage, a toolbar nobody asked for, and
no margin to put anything in. `pdf.js` renders each page onto a canvas on this
application's white ground, and hands back the page's text layer while it is at
it.

The reader is loaded when a finished résumé is on screen and not before:
`pdf.js` is most of a megabyte, and bundled eagerly it was paid for by every
visit, including the many that never generate anything. Split out, the first
load is 319 kB and the reader's 486 kB arrives in the second where a PDF is
about to be drawn.

That text layer is what makes the margin notes *anchored* rather than stacked.
The model returns `annotations` with the resume: up to five notes, each naming a
section and quoting a line from it. The quote is looked up among the text items,
whose transforms carry their y coordinates, so a note lands beside the lines it
explains and an arrow points at them; the one the reader is level with is the
one drawn bright, and it follows the page down on scroll. A quote that cannot be
found falls back to the section heading, then to a card under the page. Below
the breakpoint there is no margin at all, so every note becomes a card.

Under the page: the match, as a ring that fills and a number that counts up with
it — `prefers-reduced-motion` gets the final state at once, because somebody
asking for less movement is not asking for less information. Under that, what
the posting wanted and the profile does not have, each with the model's reason
for why it is worth learning *for this profile*, and a button that puts it on
the roadmap unlearned.

## Three languages, and a theme that can follow the machine

The interface speaks Portuguese, English and Spanish. There is no i18n library:
`dictionary.ts` holds three tables and the one function that fills them,
`strings.ts` is the content, `i18n.tsx` is a provider and a `t()`. The whole
machinery is thirty lines, and every interesting decision would still have been
ours with a framework in the way.

- **Keys are flat and dotted, grouped by where they are read** — `generate.*` is
  the generator, `account.*` is the account page. A key names its place, so a
  string with no home is obvious.
- **A missing key falls back to Portuguese, then to the key itself.** Not to an
  empty string: a hole in a screen says nothing about what was meant to be
  there, and `generate.submit` on a button at least says where to go and fix it.
- **`i18n.tsx` imports `strings.ts` for its side effect**, so anything that
  translates has the words — including a test that renders one component with no
  application around it. That is also why the tables live in a third module:
  the other way round is a cycle that writes into a `const` before it exists.
- **The interface's language and the résumé's language are two different
  choices.** Somebody reading this in Portuguese may well be applying to a
  vacancy in English, so the document's language is picked on the form that
  generates it — and that list is written in each language, because that is what
  somebody scanning for their own is looking for.

The theme has three states, not two: light, dark, and *system*. The third is the
default and it follows `prefers-color-scheme`, which is what somebody whose
laptop goes dark at sunset is asking for — a two-way switch silently overrides
that the first time it is touched. The choice is stamped on `<html>` as
`data-theme` and remembered per browser; in `system` no attribute is set at all
and CSS decides.

Dark is the same design with the light source moved, not a filter over the light
one: on white paper a pane is a hair *darker* than the ground, and on a dark
ground it is a hair *lighter*. The résumé's own page stays white in both, because
it is a document and a PDF has no dark mode.

## The design language: white paper, glass in the things on it

The ground is plain white. The things on it are the material: translucent panes
that blur and saturate whatever passes behind them —
`backdrop-filter: saturate(160%) blur(22px)` — and there are no `box-shadow`s
anywhere in [`src/styles.css`](src/styles.css). A pane is separated from the
paper by its own fill, and the hairline that edges it is deliberately almost
nothing (5% at the strongest).

On a white ground a white pane would be invisible, so the hierarchy runs the
other way: a pane is a hair cooler and darker than the paper, and what sits
inside a pane goes back to white — an input on a card, a chip on a pane, a card
on the page. Three per cent at a time, and no borders needed to hold it up.

The blur still does real work where surfaces actually overlap: the sticky top
bar and the sidebar with the page scrolling under them, and a popup over the
page it belongs to. A browser without `backdrop-filter` gets the same tints at
full opacity through an `@supports not` block, which on white paper is very
nearly the same picture.

## One layout, two shapes

There is one breakpoint that matters, at 860px, and it is not a device width:
it is where a 240px fixed column stops leaving enough room for a form beside
it. Below it the sidebar becomes a drawer that slides in over the page — the
same `Sidebar`, the same markup, moved by CSS — and the top bar grows the button
that opens it.

A second copy of the navigation rendered as a bottom tab bar would be one tap
closer, and was not worth two lists to keep in step with `sections.ts` and a
place for the account and the install offer to go missing from.

Three things that only show up on a real phone:

- **The popup becomes a sheet.** Full width, anchored to the bottom edge, rounded
  only where the corners are visible. Grown from the bottom because that is the
  half of the screen a thumb reaches.
- **Grid tracks are `minmax(0, 1fr)`, never `1fr` or the implicit `auto`.** Both
  of those floor a track at its content's minimum width, and one
  `white-space: nowrap` inside makes that minimum the whole string — the resume
  title in the history list pushed the card out past the right edge of the page,
  and the `text-overflow: ellipsis` on it was decoration that could never fire.
  Nothing was too wide; the column was refusing to be narrower than its longest
  unbreakable child.
- **`100dvh`, not `100vh`.** On a phone `vh` is the *tall* viewport, which the
  browser's own chrome overlaps, so a full-height column ends up underneath the
  address bar.

## Why form controls are 16px on a touch screen

iOS zooms the page when a focused control has text smaller than 16px, and it
does not zoom back out — so every field after the first is typed into a layout
shifted sideways. The usual shortcut is `maximum-scale=1` in the viewport tag,
which stops it by taking pinch-zoom away from everybody, including whoever
needed it to read the page at all. Sizing the controls under
`@media (pointer: coarse)` fixes the same thing and costs nobody anything.

The same block grows the icon buttons from 26px to 34px, and restates the resting
value of every `:hover` rule: a finger cannot hover, but a phone leaves the last
thing tapped looking hovered until something else is tapped, so the section you
just navigated away from went on looking like the one under the pointer.

## Installing it as an app

`public/` holds what a browser wants before it will offer to install this: a
manifest, a service worker, and PNG icons at 192 and 512 plus a maskable one and
an `apple-touch-icon`. Flask serves them from the root in
[`app/presentation/http/spa.py`](../app/presentation/http/spa.py), which is not
a detail — a worker's scope is the directory it was served from, so `/sw.js` can
control the application and `/assets/sw.js` could control nothing.

The worker is deliberately small. There is no offline story worth pretending to
here, because every useful action is a model call, so it does the two things it
can do honestly: the app shell network-first with a cache fallback, `/assets/*`
cache-first and kept (the names carry a content hash, so a name in the cache is
the file it always was), and **`/api`, `/auth` and the PDFs not intercepted at
all**. A cache that answered for `/api` would eventually show somebody another
session's profile, and no cold-start gain is worth that. It is registered only
in a production build: in development the bundle is unhashed, and a worker
caching it answers every reload with the code from before the edit.

The offer to install is in two places, because browsers disagree about whether
one exists. Chromium hands over a `beforeinstallprompt` event, which
`useInstall` captures and `InstallOffer` raises from a button. iOS fires nothing
and reads no manifest, and desktop Firefox has no install at all — so the same
click opens the words for doing it by hand instead. Either way the option is on
screen from the first render: it sits at the foot of the navigation until the app
is installed, and a phone also gets a banner it can dismiss for the session.
Waiting for the browser to decide the visitor is engaged enough would mean an
offer nobody ever finds.

## Layout

```
src/
├── api/
│   ├── schema.d.ts     generated; do not edit
│   └── client.ts       the typed client: credentials, CSRF, errors
├── hooks/
│   ├── useSession.ts   who is signed in, and whether sign-in exists at all
│   ├── useProfileEditor.ts  one section held as a draft, sent whole on save
│   ├── usePostingReading.ts debounced reading of the posting, paid for once
│   ├── useGeneration.ts  the POST, the polling, and stopping on unmount
│   ├── usePostingImport.ts  a link opened, and the two kinds of failure kept apart
│   └── useInstall.ts   whether this is installed, and how to install it
├── sections.ts         the sections, and how a hash becomes a route
├── dictionary.ts       three tables, and the function that fills them
├── strings.ts          every sentence, in three languages
├── i18n.tsx            the provider and `t()`; loads the strings itself
├── profile.ts          what the profile is made of, in words
├── components/         one concern each, no state beyond their own
│   ├── Modal.tsx       the popup: Escape, a focus trap, an unsaved-work guard
│   ├── ProfileSectionDialog.tsx  which block the URL named, in that popup
│   ├── Roadmap.tsx     the table of what is learned, and the path below it
│   ├── PostingLink.tsx  the one field the vacancy starts with
│   ├── Install.tsx     the offer to install: the menu entry and the banner
│   └── Account.tsx     the session, where the password lives, the danger zone
├── test/               client, hook and page tests
└── ../public/          manifest, service worker, icons — copied to the root
```

The profile's field list and section names live in `profile.ts` because two
pages need the same ones — the page that shows the profile and the form that
changes it. Kept in each, a field renamed on the form would keep its old name on
the page that reads it.

## Tests

152 tests in about twenty seconds, none of them touching the network: the client is
tested against a stubbed `fetch`, and the page against a stubbed client. They
cover what a user meets — the button that stays out of reach until the posting is
long enough, the warning that appears above the download link, the sign-in gate
drawn from whatever providers the server actually reports, the profile page
proving it has no field to type in before a popup is opened, the delete button
that stays out of reach until the word is typed, and the install offer standing
there before any browser has offered a prompt of its own.
