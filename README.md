# webcompdoc

A lightweight dev tool for loading and previewing web components from an ES module bundle URL. Built with plain JavaScript and CSS, no frameworks.

## What it does

Point it at a `bundle.mjs` URL, hit **Load**, and it will:

- Dynamically import the bundle and intercept `customElements.define` to discover every component it registers
- List all discovered components in the sidebar
- Render the selected component live in a preview area
- Surface `observedAttributes` as editable inputs that update the element in real time
- Generate a usage snippet that reflects the current attribute values

## Getting started

```bash
npm install
npm run dev       # starts on http://localhost:3000
```

## Usage

1. Start your web component's dev/build server so the bundle is reachable over HTTP with CORS headers (`Access-Control-Allow-Origin: *`)
2. Paste the bundle URL into webcompdoc and press **Load** or hit Enter
3. Click a component in the sidebar to preview it
4. Edit attribute values to see the component react live

## Requirements for the bundle

| Requirement | Why |
|---|---|
| ES module (`.mjs` or `type: module`) | Loaded via dynamic `import()` |
| Registers via `customElements.define` | That's how components are discovered |
| CORS headers on the server | Cross-origin `import()` requires it |

## CORS note

If you see *"Failed to fetch bundle"*, the server serving the bundle needs to set the header:

```
Access-Control-Allow-Origin: *
```

Most Angular / Vite dev servers do this. For a custom static server see the example below.

## Example: Angular Elements bundle

The `sample-web-comp` project in this repo is a ready-made Angular 22 + Material M3 web component. To run it alongside webcompdoc:

```bash
# Terminal 1 — web component dev server (port 4201)
cd ../sample-web-comp
npm run serve:wc

# Terminal 2 — webcompdoc (port 3000)
cd ../webcompdoc
npm run dev
```

Then paste `http://localhost:4201/bundle.mjs` into webcompdoc.

## Project structure

```
webcompdoc/
├── index.html        # single-page shell
└── src/
    ├── main.js       # all app logic (~130 lines, no dependencies)
    └── style.css     # two-panel layout, dev-tool dark sidebar
```

## Tech

- Plain JavaScript (ES modules) and CSS — zero runtime dependencies
- [Vite](https://vite.dev) for dev server and build only
