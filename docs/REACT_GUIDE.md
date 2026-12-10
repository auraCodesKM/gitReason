# React guide for the viva

Every topic sir listed: a simple answer, then where it is in **our** code. All paths start from `client/src/`.

**Learn these five files first.** They cover almost everything:

| File | Topics it shows |
|---|---|
| `main.jsx` | how React starts, BrowserRouter, context provider |
| `App.jsx` | Routes, Route, Fragment, useEffect |
| `context/AuthContext.jsx` | Context API, useState, useEffect, custom hook |
| `components/common/RepoInputForm.jsx` | form, event handling, controlled component, props, Fragment |
| `components/dashboard/MetricCard.jsx` | smallest reusable component with props |

---

## 1. Install and run

```bash
npm create vite@latest my-app -- --template react   # modern way (we used Vite)
npx create-react-app my-app                         # old way (deprecated since 2025)
```

Run our project:

```bash
cd client
npm install       # downloads everything in package.json into node_modules
npm run dev       # development server, http://localhost:5173
npm run build     # makes the final files in dist/ for deployment
npm run preview   # tries out the built files
```

**Why Vite and not create-react-app?** Vite starts almost instantly because it serves only the files the page asks for. create-react-app bundles the whole project first, and it is no longer maintained.

**`npm` vs `npx`:** npm *installs* a package, npx *runs* one without installing it permanently.

## 2. Intro to React and folder structure

React is a JavaScript **library** for building user interfaces from components. Made by Facebook (Meta). It is **declarative**: we describe how the screen should look for the current data, and React updates the page.

```text
client/
  index.html        the only HTML page; has <div id="root"></div>
  package.json      dependencies and commands (dev, build)
  vite.config.js    Vite settings
  public/           files served as they are (video, images)
  src/
    main.jsx        entry point: puts React into #root
    App.jsx         which URL shows which page
    pages/          one component per page (Home, SignIn, Dashboard, Settings, Analyze)
    components/     reusable pieces, grouped by where they are used
      common/       used everywhere (logo, loader, form)
      home/  dashboard/  settings/  analyze/
    context/        data shared with the whole app (the signed-in user)
    hooks/          our own custom hooks
    utils/          plain JavaScript helpers (no React)
    styles/         CSS for whole pages
```

**How the app starts:** browser loads `index.html` → it loads `main.jsx` → `createRoot(document.getElementById("root")).render(...)` → `App.jsx` picks a page from the URL.

**Why is it a Single Page Application (SPA)?** There is one HTML file. React changes what is inside it; the browser does not load a new page.

### React advantages

1. **Reusability:** write a component once, use it many times. `MetricCard` is used four times on the dashboard; `RepoInputForm` is used in `Hero` and `FinalCTA`.
2. **Virtual DOM:** only the changed part of the page is updated.
3. **One-way data flow:** data goes parent → child by props, so bugs are easier to trace.
4. **Hooks:** state and other features in simple functions.
5. **Big ecosystem:** React Router, Vite, D3 and more.

## 3. Components and Fragment

A component is a **JavaScript function that returns JSX**. Its name must start with a **capital letter**; React treats lowercase names as HTML tags.

```jsx
// components/dashboard/MetricCard.jsx is used like this:
<MetricCard label="Codebases analyzed" value={3} icon={FolderGit} />
```

**JSX rules:** one parent element, `className` instead of `class`, JavaScript goes inside `{ }`, every tag must be closed.

**Functional vs class component:** functional is modern and uses hooks. Class is older and uses `this.state` and `render()`. We have exactly one class component, `components/analyze/graph/GraphErrorBoundary.jsx`, because React only supports error boundaries as classes.

**Fragment** `<>...</>`: a component must return *one* parent. A Fragment groups elements **without adding an extra `<div>`** to the page. Used in `App.jsx`, `pages/HomePage.jsx`, `RepoInputForm.jsx`. Long form: `<React.Fragment key={id}>`, needed only when you want a `key`.

**Conditional rendering:** `{loading && <Loader />}` or `{user ? <A /> : <B />}`. See `pages/AnalyzePage.jsx`.

**Lists and keys:** `items.map(item => <li key={item.id}>...</li>)`. The `key` tells React which item is which. See `components/analyze/AnalysisProgress.jsx`.

## 4. DOM and Virtual DOM

**DOM:** the browser's tree of page elements. Changing it is slow, because the browser may have to recalculate layout and repaint.

**Virtual DOM:** a lightweight **copy of the DOM in memory**, made of JavaScript objects.

1. State changes → the component function runs again → React makes a **new** virtual DOM.
2. React compares it with the **old** one. This is **diffing**.
3. React changes **only the different parts** in the real DOM. The whole process is **reconciliation**.

*Our example:* type in the repository box (`RepoInputForm`). Each key press re-renders that component, but in the real page only the input's value changes. To demonstrate: DevTools → Elements → only the changed element flashes.

*In the browser:* `index.html` has an empty `<div id="root">`. Everything else you see in the Elements tab was put there by **ReactDOM**.

## 5. Hooks

Hooks are functions starting with `use` that give features to functional components.

**Rules:** (1) call them only at the **top level**, never inside `if`, loops or nested functions; (2) call them only from components or other hooks.

### useState: the component's memory

```jsx
const [repo, setRepo] = useState("");
//     value  setter          starting value
```

Calling the setter makes React **re-render**. Changing a normal variable does not, and a normal variable is reset on each render.

Functional update, when the new value depends on the old one: `setSidebarOpen((isOpen) => !isOpen)` in `DashboardLayout.jsx`.

### useEffect: do something after rendering

For work outside React: calling the server, timers, event listeners.

| Code | When it runs |
|---|---|
| `useEffect(fn)` | after **every** render |
| `useEffect(fn, [])` | **once**, after the first render |
| `useEffect(fn, [repo])` | first render and whenever `repo` changes |
| `return () => {...}` inside it | **cleanup**: before the next run, and when the component is removed |

- Once: `context/AuthContext.jsx` asks the server who is signed in.
- With dependency and cleanup: `hooks/useAnalysis.js` opens a stream when `repo` changes; the cleanup closes it.

**What if you forget `[]`?** It runs after every render. If it also sets state: render → effect → set state → render ... an **infinite loop**.

**Why does an effect run twice in development?** `React.StrictMode` (in `main.jsx`) does that on purpose to reveal missing cleanups. Not in production.

### Other hooks we use

| Hook | What it does | Where |
|---|---|---|
| `useContext` | reads a context | `context/AuthContext.jsx` |
| `useRef` | reaches a real DOM element; changing it does not re-render | `components/home/Hero.jsx` (the video) |
| `useMemo` | remembers a calculated result | `hooks/useDashboardData.js` |
| `useNavigate`, `useSearchParams`, `useLocation` | from React Router | `hooks/useRepoCheck.js`, `pages/AnalyzePage.jsx`, `Sidebar.jsx` |

**Custom hook:** our own function starting with `use` that uses other hooks, so logic can be reused. Ours are in `hooks/`. `useRepoCheck` is used by both `RepoInputForm` and `AnalyzeRepoButton`.

## 6. Babel

Browsers do not understand JSX. **Babel** is a **compiler** that turns JSX and new JavaScript into plain JavaScript:

```jsx
<h1 className="title">Hello</h1>
// becomes (simplified)
React.createElement("h1", { className: "title" }, "Hello")
```

**If sir asks "where is Babel in your project?"** Be exact: create-react-app uses Babel. Our Vite version does the same job with a faster compiler called **Oxc**, through `@vitejs/plugin-react` in `vite.config.js`. The idea is identical: JSX → JavaScript.

## 7. React forms and event handling

```jsx
// components/common/RepoInputForm.jsx (shortened)
function handleSubmit(event) {
  event.preventDefault();          // stop the browser reloading the page
  if (repo.trim()) checkRepo(repo);
}

<form onSubmit={handleSubmit}>
  <input value={repo} onChange={handleChange} />
</form>
```

- Event names are **camelCase**: `onClick`, `onChange`, `onSubmit`.
- Pass the function, **don't call it**: `onClick={save}`, not `onClick={save()}`. The second runs during every render.
- With an argument: `onClick={() => save(id)}`.
- React passes a **synthetic event**: a wrapper that works the same in every browser.

## 8. Controlled component

A form input whose value is **controlled by React state**:

```jsx
<input value={repo} onChange={(e) => setRepo(e.target.value)} />
```

The loop: user types → `onChange` → `setRepo` → re-render → the input shows `repo`. State is the **single source of truth**.

**Uncontrolled:** the DOM keeps the value and we read it with a `ref`. File inputs are always uncontrolled, for browser security (see `components/analyze/documents/DocumentsTab.jsx`).

**Why controlled?** We can check or change the text while the user types. Ours turns `https://github.com/owner/repo` into `owner/repo`.

More controlled inputs: `pages/SignInPage.jsx`, `components/settings/GeminiKeySection.jsx`.

**"What happens with `value` but no `onChange`?"** The box becomes read-only: you cannot type in it.

## 9. Props, props drilling and Context API

**Props** are inputs a parent gives a child. They are **read-only**.

```jsx
<AnalysisError code="not_found" />        // parent gives
function AnalysisError({ code }) { ... }  // child receives
```

**Child → parent:** the parent passes a function. `SettingsPage` gives `GeminiKeySection` an `onChange` function; the child calls it after saving the key.

**`children`:** whatever is between the tags. `DashboardLayout.jsx` and `ProtectedRoute.jsx` use it.

| Props | State |
|---|---|
| come from the parent | belongs to the component |
| read-only | changed with the setter |

**Lifting state up:** two siblings need the same state, so their parent owns it. `DashboardLayout` owns `sidebarOpen` for `Sidebar` and `DashboardHeader`.

### Props drilling

Passing a prop through components that **don't need it**, only so a deeper one can have it.

*Still in our code (short and fine):* `AnalyzePage` → `ArchitectureView` → `TreeNode` → `TreeNode` → ... passes the "open file" function down.

*Our real problem:* the signed-in `user` had to go

```text
DashboardPage → DashboardHeader → AccountMenu     (header only passes it along)
```

### Context API: the solution

Shares data with any component, without passing props. Three steps, all in `context/AuthContext.jsx`:

```jsx
const AuthContext = createContext(null);                          // 1. create
<AuthContext.Provider value={{ user, ... }}>{children}</...>      // 2. provide (main.jsx wraps the app)
const { user } = useContext(AuthContext);                         // 3. use
```

Now `AccountMenu` just says `const { user, signOut } = useAuth();`.

**Why not use context for everything?** When a context value changes, every component using it re-renders, and components become harder to reuse. Use it for app-wide data: user, theme, language.

## 10. React Router DOM

```bash
npm install react-router-dom
```

| Part | Job | Where |
|---|---|---|
| `BrowserRouter` | wraps the app and watches the URL | `main.jsx` |
| `Routes` | looks at all routes, shows the matching one | `App.jsx` |
| `Route` | one rule: this `path` shows this `element` | `App.jsx` |
| `Link` | changes page **without reloading** | `Sidebar.jsx`, `AnalyzeTopbar.jsx` |

```jsx
<Routes>
  <Route path="/" element={<HomePage />} />
  <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
  <Route path="*" element={<HomePage />} />   {/* anything else */}
</Routes>
```

**`Link` vs `<a>`:** `<a>` makes the browser download the page again, so React state is lost. `Link` only swaps the component. *Demo:* DevTools → Network → click Settings in the sidebar: no new page load.

**Where we still use `<a>`:** links to other sites (Gemini key page), `#section` jumps, and `terms.html`.

**Protected route:** `components/common/ProtectedRoute.jsx`. Not signed in → `<Navigate to="/sign" />`.

**Moving from code:** `const navigate = useNavigate(); navigate("/analyze")` in `hooks/useRepoCheck.js`.

---

## Likely cross-questions

1. **Library or framework?** Library. It handles only the UI; routing comes from React Router.
2. **State or a normal variable?** A normal variable does not trigger a re-render and is lost on the next one.
3. **Why keys in lists? Why not the index?** Keys identify items for diffing. If the order changes, an index points to the wrong item.
4. **Is `setState` immediate?** No. React batches updates; the new value is seen in the **next** render.
5. **Can props be changed by the child?** No, they are read-only.
6. **What makes a component re-render?** Its state changes, its parent re-renders, or a context it uses changes.
7. **Real DOM vs virtual DOM?** Real is the browser's and slow to change; virtual is an in-memory copy React uses to find the smallest change.
8. **What is JSX?** HTML-like syntax inside JavaScript; it is compiled to function calls.
9. **Difference between `package.json` and `node_modules`?** The first is the list, the second is the downloaded code (never put on GitHub).
10. **Why is `sign in` not a `Link`?** GitHub login must leave our site, so `SignInPage` uses `window.location.href`.
11. **How does the frontend talk to the backend?** `utils/api.js` (`apiFetch`) calls `/api/...`. Locally Vite forwards those calls to port 4000.
12. **`ReactDOM` vs `React`?** React defines components; ReactDOM puts them into the browser page.

## Five-minute demo

1. `main.jsx` → `App.jsx`: entry point, router, context.
2. Home page: type in the repository box; explain the controlled component (`RepoInputForm.jsx`).
3. Click **Sign In**, then **Back to home**: no reload. That is `Link`.
4. Open `/dashboard` while signed out: you are sent to `/sign`. That is `ProtectedRoute` with context.
5. Analyze a repository: `useAnalysis.js` (useEffect + cleanup) and the tabs (useState + conditional rendering).

## Be honest if asked

- The home page **describes** the full vision (code parsing, embeddings, git history, risk). What works today: file tree + README → Gemini → explanation, graph and system design. Don't claim the rest is built.
- The system design canvas (HLD tab) uses Breakscale, an open-source project (MIT licence), shown in an iframe. We generate its input and added the AI component types.
