// Intercept customElements.define to capture all registrations
const registry = new Map(); // name -> { name, ctor, attrs }
const sessionNames = new Set(); // all names seen this page load

const _define = customElements.define.bind(customElements);
customElements.define = (name, ctor, opts) => {
  sessionNames.add(name);
  if (!registry.has(name)) {
    registry.set(name, {
      name,
      ctor,
      attrs: Array.isArray(ctor.observedAttributes) ? [...ctor.observedAttributes] : [],
    });
  }
  try {
    _define(name, ctor, opts);
  } catch {
    // swallow "already defined" errors on re-load
  }
};

// DOM refs
const bundleUrlInput = document.getElementById('bundle-url');
const loadBtn = document.getElementById('load-btn');
const statusEl = document.getElementById('status');
const componentsList = document.getElementById('components-list');
const emptyState = document.getElementById('empty-state');
const previewPane = document.getElementById('preview-pane');
const previewTag = document.getElementById('preview-tag');
const previewBox = document.getElementById('preview-box');
const attrsGrid = document.getElementById('attrs-grid');
const usageSnippet = document.getElementById('usage-snippet');

let selected = null;

loadBtn.addEventListener('click', loadBundle);
bundleUrlInput.addEventListener('keydown', e => { if (e.key === 'Enter') loadBundle(); });

async function loadBundle() {
  const url = bundleUrlInput.value.trim();
  if (!url) return;

  const beforeNames = new Set(sessionNames);
  loadBtn.disabled = true;
  showStatus('loading', 'Loading bundle…');

  try {
    await import(/* @vite-ignore */ url);

    const newNames = [...sessionNames].filter(n => !beforeNames.has(n));

    if (newNames.length === 0) {
      showStatus('warning', 'Bundle loaded — no new components registered');
    } else {
      showStatus('success', `Found ${newNames.length} component${newNames.length !== 1 ? 's' : ''}`);
      renderList();
      selectComponent(newNames[0]);
    }
  } catch (err) {
    const msg = err instanceof TypeError && err.message.includes('Failed to fetch')
      ? 'Failed to fetch bundle. Check the URL and CORS headers on the server.'
      : err.message;
    showStatus('error', msg);
    console.error('[webcompdoc]', err);
  }

  loadBtn.disabled = false;
}

function showStatus(type, msg) {
  statusEl.className = `status ${type}`;
  statusEl.textContent = msg;
  statusEl.classList.remove('hidden');
}

function renderList() {
  componentsList.innerHTML = '';
  for (const name of registry.keys()) {
    const btn = document.createElement('button');
    btn.className = 'component-item' + (name === selected ? ' active' : '');
    btn.textContent = `<${name}>`;
    btn.title = name;
    btn.addEventListener('click', () => selectComponent(name));
    componentsList.appendChild(btn);
  }
}

function selectComponent(name) {
  selected = name;
  renderList();

  const info = registry.get(name);
  if (!info) return;

  emptyState.classList.add('hidden');
  previewPane.classList.remove('hidden');
  previewTag.textContent = `<${name}>`;

  renderAttrs(info);
  renderPreview(info);
  updateUsage(info);
}

function renderPreview(info) {
  previewBox.innerHTML = '';
  const el = document.createElement(info.name);
  previewBox.appendChild(el);
}

function renderAttrs(info) {
  attrsGrid.innerHTML = '';

  if (info.attrs.length === 0) {
    const p = document.createElement('p');
    p.className = 'no-attrs';
    p.textContent = 'No observed attributes defined on this component.';
    attrsGrid.appendChild(p);
    return;
  }

  for (const attr of info.attrs) {
    const label = document.createElement('span');
    label.className = 'attr-label';
    label.textContent = attr;

    const input = document.createElement('input');
    input.className = 'attr-input';
    input.dataset.attr = attr;
    input.placeholder = `value for ${attr}`;

    input.addEventListener('input', () => {
      const el = previewBox.firstElementChild;
      if (!el) return;
      if (input.value) {
        el.setAttribute(attr, input.value);
      } else {
        el.removeAttribute(attr);
      }
      updateUsage(info);
    });

    attrsGrid.appendChild(label);
    attrsGrid.appendChild(input);
  }
}

function updateUsage(info) {
  const inputs = attrsGrid.querySelectorAll('.attr-input');
  const attrLines = [];

  for (const input of inputs) {
    if (input.value) {
      attrLines.push(`  ${input.dataset.attr}="${escapeAttr(input.value)}"`);
    }
  }

  const tag = info.name;
  usageSnippet.textContent = attrLines.length === 0
    ? `<${tag}></${tag}>`
    : `<${tag}\n${attrLines.join('\n')}\n></${tag}>`;
}

function escapeAttr(val) {
  return val.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}
