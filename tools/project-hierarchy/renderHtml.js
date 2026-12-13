function serializeForScript(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderHtml(data) {
  const safeJson = serializeForScript(data);
  const title = `${escapeHtml(data.projectName)} — Project Hierarchy Visualizer`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${title}</title>
<style>
  :root {
    --fb-fg: #18181b;
    --fb-muted: #71717a;
    --fb-card: #ffffff;
    --fb-secondary: #f4f4f5;
    --fb-border: #e4e4e7;
    --fb-primary: #2563eb;
    --fb-primary-fg: #ffffff;
    --fb-warning: #d97706;
    --fb-chart-1: #2563eb;
    --fb-chart-2: #16a34a;
    --fb-chart-3: #d97706;
    --fb-chart-4: #7c3aed;
    --fb-chart-5: #0891b2;
    --fb-chart-6: #64748b;
    --fb-radius: 10px;
    --fb-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
    --fb-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;

    --v-fg: var(--foreground, var(--fb-fg));
    --v-muted: var(--muted-foreground, var(--fb-muted));
    --v-card: var(--card, var(--fb-card));
    --v-secondary: var(--secondary, var(--fb-secondary));
    --v-border: var(--border, var(--fb-border));
    --v-primary: var(--primary, var(--fb-primary));
    --v-primary-fg: var(--primary-foreground, var(--fb-primary-fg));
    --v-warning: var(--warning, var(--fb-warning));
    --v-radius: var(--radius, var(--fb-radius));
    --v-sans: var(--font-sans, var(--fb-sans));
    --v-mono: var(--font-mono, var(--fb-mono));

    --cat-root: var(--primary, var(--fb-primary));
    --cat-frontend: var(--chart-1, var(--fb-chart-1));
    --cat-backend: var(--chart-2, var(--fb-chart-2));
    --cat-assets: var(--chart-3, var(--fb-chart-3));
    --cat-config: var(--chart-4, var(--fb-chart-4));
    --cat-tools: var(--chart-5, var(--fb-chart-5));
    --cat-other: var(--chart-6, var(--fb-chart-6));
  }

  @media (prefers-color-scheme: dark) {
    :root {
      --fb-fg: #f4f4f5;
      --fb-muted: #a1a1aa;
      --fb-card: #18181b;
      --fb-secondary: #27272a;
      --fb-border: #3f3f46;
      --fb-primary: #60a5fa;
      --fb-primary-fg: #09090b;
      --fb-chart-1: #60a5fa;
      --fb-chart-2: #4ade80;
      --fb-chart-3: #fbbf24;
      --fb-chart-4: #a78bfa;
      --fb-chart-5: #22d3ee;
      --fb-chart-6: #94a3b8;
    }
  }

  * {
    box-sizing: border-box;
  }

  html, body {
    margin: 0;
    padding: 0;
    color: var(--v-fg);
    font-family: var(--v-sans);
    font-size: 13px;
    line-height: 1.45;
  }

  .app {
    display: flex;
    flex-direction: column;
    gap: 12px;
    width: 100%;
    max-width: 1240px;
    margin: 0 auto;
  }

  /* KPI Strip */
  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
  }

  @media (max-width: 600px) {
    .kpi-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  .kpi-card {
    background: var(--v-card);
    border: 1px solid var(--v-border);
    border-radius: var(--v-radius);
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .kpi-label {
    font-size: 11px;
    color: var(--v-muted);
    text-transform: uppercase;
    letter-spacing: 0.04em;
    font-weight: 600;
  }

  .kpi-value {
    font-size: 20px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--v-fg);
  }

  .kpi-sub {
    font-size: 11px;
    color: var(--v-muted);
  }

  /* Main Panel */
  .panel {
    background: var(--v-card);
    border: 1px solid var(--v-border);
    border-radius: var(--v-radius);
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  /* Controls */
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .tabs {
    display: inline-flex;
    background: var(--v-secondary);
    border-radius: calc(var(--v-radius) - 2px);
    padding: 3px;
    gap: 2px;
  }

  .tab-btn {
    border: none;
    background: transparent;
    color: var(--v-muted);
    font-family: inherit;
    font-size: 12px;
    font-weight: 600;
    padding: 5px 10px;
    border-radius: calc(var(--v-radius) - 4px);
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease;
  }

  .tab-btn:hover {
    color: var(--v-fg);
  }

  .tab-btn.active {
    background: var(--v-card);
    color: var(--v-fg);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
  }

  .search-wrap {
    display: flex;
    align-items: center;
    gap: 6px;
    flex: 1 1 180px;
    max-width: 260px;
  }

  .search-input {
    width: 100%;
    padding: 6px 10px;
    font-size: 12px;
    font-family: inherit;
    color: var(--v-fg);
    background: var(--v-secondary);
    border: 1px solid var(--v-border);
    border-radius: calc(var(--v-radius) - 3px);
    outline: none;
  }

  .search-input:focus {
    border-color: var(--v-primary);
  }

  .filter-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .pills {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }

  .pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 9px;
    border-radius: 999px;
    border: 1px solid var(--v-border);
    background: transparent;
    color: var(--v-muted);
    font-size: 11px;
    font-weight: 600;
    font-family: inherit;
    cursor: pointer;
    transition: all 0.12s ease;
  }

  .pill:hover {
    color: var(--v-fg);
    border-color: var(--v-muted);
  }

  .pill.active {
    background: var(--v-secondary);
    color: var(--v-fg);
    border-color: var(--v-primary);
  }

  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    display: inline-block;
    flex-shrink: 0;
  }

  .action-group {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .small-btn {
    border: 1px solid var(--v-border);
    background: var(--v-secondary);
    color: var(--v-fg);
    font-family: inherit;
    font-size: 11px;
    font-weight: 600;
    padding: 4px 8px;
    border-radius: calc(var(--v-radius) - 4px);
    cursor: pointer;
  }

  .small-btn:hover {
    border-color: var(--v-primary);
  }

  /* Category Distribution Bar */
  .dist-bar {
    display: flex;
    height: 8px;
    width: 100%;
    border-radius: 999px;
    overflow: hidden;
    background: var(--v-secondary);
    gap: 1px;
  }

  .dist-seg {
    height: 100%;
    transition: opacity 0.15s ease;
    cursor: pointer;
  }

  .dist-seg:hover {
    opacity: 0.8;
  }

  /* Tree SVG Viewport */
  .stage-box {
    position: relative;
    border: 1px solid var(--v-border);
    border-radius: calc(var(--v-radius) - 2px);
    background: var(--v-secondary);
    overflow: auto;
    height: 410px;
  }

  .tree-svg {
    display: block;
    user-select: none;
  }

  .tree-link {
    fill: none;
    stroke: var(--v-border);
    stroke-width: 1.5;
  }

  .tree-node {
    cursor: pointer;
  }

  .tree-node-bg {
    fill: var(--v-card);
    stroke: var(--v-border);
    stroke-width: 1.1;
    transition: stroke 0.12s ease;
  }

  .tree-node:hover .tree-node-bg {
    stroke: var(--v-primary);
  }

  .tree-node.selected .tree-node-bg {
    stroke: var(--v-primary);
    stroke-width: 2;
  }

  .tree-node.related-out .tree-node-bg {
    stroke: var(--cat-backend);
    stroke-width: 1.8;
    stroke-dasharray: 3 2;
  }

  .tree-node.related-in .tree-node-bg {
    stroke: var(--cat-assets);
    stroke-width: 1.8;
    stroke-dasharray: 3 2;
  }

  .tree-node.dimmed {
    opacity: 0.28;
  }

  .tree-label {
    fill: var(--v-fg);
    font-family: var(--v-mono);
    font-size: 11px;
    font-weight: 500;
  }

  .tree-node.is-dir .tree-label {
    font-family: var(--v-sans);
    font-weight: 600;
    font-size: 11.5px;
  }

  .tree-meta {
    fill: var(--v-muted);
    font-family: var(--v-sans);
    font-size: 10px;
  }

  /* Treemap */
  .treemap-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .breadcrumbs {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    font-family: var(--v-mono);
    font-size: 12px;
  }

  .crumb-btn {
    border: none;
    background: var(--v-secondary);
    color: var(--v-fg);
    padding: 2px 7px;
    border-radius: 5px;
    cursor: pointer;
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 600;
  }

  .crumb-btn:hover {
    color: var(--v-primary);
  }

  .crumb-sep {
    color: var(--v-muted);
  }

  .treemap-stage {
    position: relative;
    width: 100%;
    height: 360px;
    border: 1px solid var(--v-border);
    border-radius: calc(var(--v-radius) - 2px);
    background: var(--v-secondary);
    overflow: hidden;
  }

  .tm-tile {
    position: absolute;
    border: 1px solid var(--v-card);
    border-radius: 5px;
    padding: 5px 7px;
    overflow: hidden;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    transition: filter 0.12s ease, transform 0.1s ease;
  }

  .tm-tile:hover {
    filter: brightness(1.08);
    z-index: 2;
  }

  .tm-tile.selected {
    outline: 2px solid var(--v-fg);
    outline-offset: -2px;
    z-index: 3;
  }

  .tm-title {
    font-size: 11px;
    font-weight: 700;
    color: #ffffff;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .tm-sub {
    font-size: 10px;
    color: rgba(255, 255, 255, 0.88);
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* Architecture & Explorer View */
  .arch-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    gap: 12px;
  }

  @media (max-width: 660px) {
    .arch-grid {
      grid-template-columns: 1fr;
    }
  }

  .explorer-box {
    border: 1px solid var(--v-border);
    border-radius: calc(var(--v-radius) - 2px);
    padding: 8px;
    height: 390px;
    overflow: auto;
    background: var(--v-secondary);
  }

  .exp-row {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 6px;
    border-radius: 5px;
    cursor: pointer;
    font-size: 12px;
  }

  .exp-row:hover {
    background: var(--v-card);
  }

  .exp-row.selected {
    background: var(--v-card);
    outline: 1px solid var(--v-primary);
  }

  .exp-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: var(--v-mono);
    font-size: 11.5px;
  }

  .exp-dir .exp-name {
    font-family: var(--v-sans);
    font-weight: 600;
  }

  .exp-badge {
    font-size: 10px;
    color: var(--v-muted);
    font-family: var(--v-mono);
    flex-shrink: 0;
  }

  .arch-cards {
    display: flex;
    flex-direction: column;
    gap: 10px;
    height: 390px;
    overflow: auto;
  }

  .mini-card {
    border: 1px solid var(--v-border);
    border-radius: calc(var(--v-radius) - 2px);
    padding: 10px 12px;
    background: var(--v-secondary);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .mini-title {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--v-muted);
  }

  .route-row, .hub-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 11.5px;
    padding: 3px 4px;
    border-radius: 4px;
    cursor: pointer;
  }

  .route-row:hover, .hub-row:hover {
    background: var(--v-card);
  }

  .method-tag {
    font-family: var(--v-mono);
    font-size: 10px;
    font-weight: 700;
    padding: 1px 5px;
    border-radius: 4px;
    background: var(--v-card);
    border: 1px solid var(--v-border);
  }

  .mono {
    font-family: var(--v-mono);
  }

  .hub-bar-wrap {
    flex: 0 0 60px;
    height: 6px;
    background: var(--v-card);
    border-radius: 999px;
    overflow: hidden;
  }

  .hub-bar {
    height: 100%;
    border-radius: 999px;
  }

  /* Inspector Panel */
  .inspector {
    background: var(--v-card);
    border: 1px solid var(--v-border);
    border-radius: var(--v-radius);
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .inspector-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .inspector-path {
    font-family: var(--v-mono);
    font-size: 13px;
    font-weight: 700;
    color: var(--v-fg);
    word-break: break-all;
  }

  .inspector-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    font-size: 11.5px;
    color: var(--v-muted);
  }

  .stat-pill {
    background: var(--v-secondary);
    border: 1px solid var(--v-border);
    border-radius: 6px;
    padding: 2px 8px;
    font-weight: 500;
    color: var(--v-fg);
  }

  .dep-columns {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  @media (max-width: 560px) {
    .dep-columns {
      grid-template-columns: 1fr;
    }
  }

  .dep-group {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .dep-label {
    font-size: 11px;
    font-weight: 600;
    color: var(--v-muted);
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }

  .chip-list {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 7px;
    border-radius: 5px;
    font-family: var(--v-mono);
    font-size: 11px;
    background: var(--v-secondary);
    border: 1px solid var(--v-border);
    color: var(--v-fg);
  }

  .chip.clickable {
    cursor: pointer;
  }

  .chip.clickable:hover {
    border-color: var(--v-primary);
    color: var(--v-primary);
  }

  .chip.warn {
    border-color: var(--v-warning);
    color: var(--v-warning);
  }

  .empty-note {
    font-size: 11.5px;
    color: var(--v-muted);
    font-style: italic;
  }

  .hidden {
    display: none !important;
  }

  .hint-footer {
    font-size: 11px;
    color: var(--v-muted);
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 6px;
  }
</style>
</head>
<body>
<div class="app">
  <div class="kpi-grid" id="kpiGrid"></div>

  <div class="panel">
    <div class="toolbar">
      <div class="tabs" role="tablist">
        <button class="tab-btn active" data-view="tree" role="tab" aria-selected="true">Hierarchy Tree</button>
        <button class="tab-btn" data-view="treemap" role="tab" aria-selected="false">Treemap</button>
        <button class="tab-btn" data-view="arch" role="tab" aria-selected="false">Explorer &amp; Architecture</button>
      </div>
      <div class="search-wrap">
        <input id="searchInput" class="search-input" type="search" placeholder="Filter files, folders, exports..." />
      </div>
    </div>

    <div class="filter-bar">
      <div class="pills" id="categoryPills"></div>
      <div class="action-group" id="treeActions">
        <button class="small-btn" id="btnExpandAll" type="button">Expand all</button>
        <button class="small-btn" id="btnCollapseDirs" type="button">Reset view</button>
        <button class="small-btn" id="btnZoomOut" type="button" title="Zoom out">−</button>
        <button class="small-btn" id="btnZoomReset" type="button" title="Reset zoom">100%</button>
        <button class="small-btn" id="btnZoomIn" type="button" title="Zoom in">+</button>
      </div>
      <div class="action-group hidden" id="treemapActions">
        <button class="small-btn active-metric" data-metric="codeLines" type="button">Code LOC</button>
        <button class="small-btn" data-metric="size" type="button">Disk Size</button>
        <button class="small-btn" data-metric="fileCount" type="button">Files</button>
      </div>
    </div>

    <div class="dist-bar" id="distBar" title="File breakdown by project layer"></div>

    <!-- View 1: SVG Hierarchy Tree -->
    <div id="viewTree">
      <div class="stage-box" id="treeStage">
        <svg id="treeSvg" class="tree-svg"></svg>
      </div>
    </div>

    <!-- View 2: Treemap -->
    <div id="viewTreemap" class="hidden">
      <div class="treemap-header">
        <div class="breadcrumbs" id="treemapCrumbs"></div>
        <span class="kpi-sub" id="treemapHint">Click a directory to drill down, or a file to inspect</span>
      </div>
      <div class="treemap-stage" id="treemapStage"></div>
    </div>

    <!-- View 3: Explorer & Architecture -->
    <div id="viewArch" class="hidden">
      <div class="arch-grid">
        <div class="explorer-box" id="explorerBox"></div>
        <div class="arch-cards" id="archCards"></div>
      </div>
    </div>

    <div class="hint-footer">
      <span id="statusLine"></span>
      <span>Click any folder to toggle or file to inspect dependencies</span>
    </div>
  </div>

  <div class="inspector" id="inspector"></div>
</div>

<script id="hierarchy-data" type="application/json">${safeJson}</script>
<script>
(function () {
  const DATA = JSON.parse(document.getElementById('hierarchy-data').textContent);

  const CAT_LABELS = {
    root: 'Root',
    frontend: 'Frontend',
    backend: 'Backend',
    assets: 'Assets',
    config: 'Config',
    tools: 'Tools',
    other: 'Other',
  };

  const CAT_COLORS = {
    root: 'var(--cat-root)',
    frontend: 'var(--cat-frontend)',
    backend: 'var(--cat-backend)',
    assets: 'var(--cat-assets)',
    config: 'var(--cat-config)',
    tools: 'var(--cat-tools)',
    other: 'var(--cat-other)',
  };

  // Index all nodes by id
  const nodeById = new Map();
  const parentById = new Map();
  function indexTree(node, parent) {
    nodeById.set(node.id, node);
    if (parent) parentById.set(node.id, parent);
    if (node.children) {
      node.children.forEach((child) => indexTree(child, node));
    }
  }
  indexTree(DATA.tree, null);

  function defaultExpandedSet() {
    const set = new Set(['.']);
    nodeById.forEach((node) => {
      if (node.type !== 'directory') return;
      if (node.depth <= 1) {
        set.add(node.id);
      } else if (
        node.depth === 2 &&
        node.category !== 'assets' &&
        node.fileCount <= 16
      ) {
        set.add(node.id);
      }
    });
    return set;
  }

  const state = {
    view: 'tree',
    category: 'all',
    search: '',
    selectedId: nodeById.has('frontend/App.jsx')
      ? 'frontend/App.jsx'
      : DATA.tree.id,
    expanded: defaultExpandedSet(),
    zoom: 1,
    treemapRootId: '.',
    treemapMetric: 'codeLines',
  };

  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function formatNum(n) {
    return Number(n || 0).toLocaleString();
  }

  function el(tag, attrs, text) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.entries(attrs).forEach(([k, v]) => {
        if (k === 'className') node.className = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
        else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
        else node.setAttribute(k, v);
      });
    }
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function svgEl(tag, attrs, text) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) {
      Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
    }
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function matchesFilter(node) {
    const q = state.search.trim().toLowerCase();
    const catOk =
      state.category === 'all' ||
      node.id === '.' ||
      node.category === state.category;

    if (node.type === 'file') {
      if (!catOk) return false;
      if (!q) return true;
      return (
        node.path.toLowerCase().includes(q) ||
        node.name.toLowerCase().includes(q) ||
        (node.exports || []).some((ex) => ex.toLowerCase().includes(q))
      );
    }

    if (!node.children || node.children.length === 0) return catOk && !q;
    const anyChildMatches = node.children.some((child) => matchesFilter(child));
    if (q) {
      return anyChildMatches || (catOk && node.path.toLowerCase().includes(q));
    }
    return anyChildMatches || (state.category === 'all');
  }

  function expandAncestors(id) {
    let curr = parentById.get(id);
    while (curr) {
      state.expanded.add(curr.id);
      curr = parentById.get(curr.id);
    }
  }

  function selectNode(id, revealInTree) {
    if (!nodeById.has(id)) return;
    state.selectedId = id;
    if (revealInTree) expandAncestors(id);
    renderAll();
  }

  // Render KPIs
  function renderKpis() {
    const s = DATA.summary;
    const grid = document.getElementById('kpiGrid');
    grid.innerHTML = '';

    const items = [
      {
        label: 'Hierarchy',
        value: formatNum(s.totalFiles) + ' files',
        sub: formatNum(s.totalDirs) + ' directories · ' + formatBytes(s.totalSize),
      },
      {
        label: 'Source Code',
        value: formatNum(s.codeLines) + ' LOC',
        sub: DATA.projectName + ' · ' + s.byExtension.length + ' file types',
      },
      {
        label: 'Module Links',
        value: formatNum(s.totalInternalEdges),
        sub: s.unresolvedCount > 0
          ? s.unresolvedCount + ' unresolved import' + (s.unresolvedCount === 1 ? '' : 's')
          : 'All internal imports resolved',
      },
      {
        label: 'App Surface',
        value: s.routes.length + ' routes · ' + s.screens.length + ' screens',
        sub: s.apiCalls.length + ' API call' + (s.apiCalls.length === 1 ? '' : 's') + ' detected',
      },
    ];

    items.forEach((item) => {
      const card = el('div', { className: 'kpi-card' });
      card.appendChild(el('div', { className: 'kpi-label' }, item.label));
      card.appendChild(el('div', { className: 'kpi-value' }, item.value));
      card.appendChild(el('div', { className: 'kpi-sub' }, item.sub));
      grid.appendChild(card);
    });
  }

  // Render category pills & stacked bar
  function renderFilters() {
    const pillsWrap = document.getElementById('categoryPills');
    pillsWrap.innerHTML = '';

    const allBtn = el('button', {
      className: 'pill' + (state.category === 'all' ? ' active' : ''),
      type: 'button',
      onClick: () => {
        state.category = 'all';
        renderAll();
      },
    }, 'All (' + DATA.summary.totalFiles + ')');
    pillsWrap.appendChild(allBtn);

    DATA.summary.byCategory.forEach((cat) => {
      const btn = el('button', {
        className: 'pill' + (state.category === cat.category ? ' active' : ''),
        type: 'button',
        onClick: () => {
          state.category = state.category === cat.category ? 'all' : cat.category;
          renderAll();
        },
      });
      btn.appendChild(el('span', { className: 'dot', style: { background: CAT_COLORS[cat.category] || CAT_COLORS.other } }));
      btn.appendChild(document.createTextNode((CAT_LABELS[cat.category] || cat.category) + ' (' + cat.files + ')'));
      pillsWrap.appendChild(btn);
    });

    const bar = document.getElementById('distBar');
    bar.innerHTML = '';
    const total = Math.max(DATA.summary.totalFiles, 1);
    DATA.summary.byCategory.forEach((cat) => {
      const pct = (cat.files / total) * 100;
      const seg = el('div', {
        className: 'dist-seg',
        title: (CAT_LABELS[cat.category] || cat.category) + ': ' + cat.files + ' files (' + formatNum(cat.codeLines) + ' LOC)',
        style: {
          width: pct.toFixed(2) + '%',
          background: CAT_COLORS[cat.category] || CAT_COLORS.other,
          opacity: state.category === 'all' || state.category === cat.category ? '1' : '0.25',
        },
        onClick: () => {
          state.category = state.category === cat.category ? 'all' : cat.category;
          renderAll();
        },
      });
      bar.appendChild(seg);
    });
  }

  // View 1: Horizontal Collapsible SVG Tree
  function renderTree() {
    const svg = document.getElementById('treeSvg');
    svg.innerHTML = '';

    const selectedNode = nodeById.get(state.selectedId);
    const outSet = new Set(selectedNode && selectedNode.imports ? selectedNode.imports : []);
    const inSet = new Set(selectedNode && selectedNode.importedBy ? selectedNode.importedBy : []);
    const hasSearch = state.search.trim().length > 0;

    const ROW_H = 30;
    const COL_W = 196;
    const NODE_W = 166;
    const NODE_H = 22;
    const PAD_X = 18;
    const PAD_Y = 18;

    let nextRow = 0;
    const placedNodes = [];
    const placedLinks = [];

    function layout(node, depth) {
      if (!matchesFilter(node)) return null;

      const isDir = node.type === 'directory';
      const isExpanded = isDir && (hasSearch || state.category !== 'all' || state.expanded.has(node.id));
      const visibleChildren = [];

      if (isDir && isExpanded && node.children) {
        node.children.forEach((child) => {
          const placed = layout(child, depth + 1);
          if (placed) visibleChildren.push(placed);
        });
      }

      let y;
      if (visibleChildren.length === 0) {
        y = PAD_Y + nextRow * ROW_H;
        nextRow += 1;
      } else {
        const firstY = visibleChildren[0].y;
        const lastY = visibleChildren[visibleChildren.length - 1].y;
        y = (firstY + lastY) / 2;
      }

      const x = PAD_X + depth * COL_W;
      const item = { node, x, y, depth, isExpanded, visibleChildren };
      placedNodes.push(item);

      visibleChildren.forEach((childItem) => {
        placedLinks.push({ parent: item, child: childItem });
      });

      return item;
    }

    layout(DATA.tree, 0);

    const maxDepth = placedNodes.reduce((m, p) => Math.max(m, p.depth), 0);
    const rawWidth = Math.max(660, PAD_X * 2 + (maxDepth + 1) * COL_W);
    const rawHeight = Math.max(380, PAD_Y * 2 + Math.max(nextRow, 1) * ROW_H);

    svg.setAttribute('viewBox', '0 0 ' + rawWidth + ' ' + rawHeight);
    svg.setAttribute('width', String(Math.round(rawWidth * state.zoom)));
    svg.setAttribute('height', String(Math.round(rawHeight * state.zoom)));

    const linkLayer = svgEl('g');
    const nodeLayer = svgEl('g');
    svg.appendChild(linkLayer);
    svg.appendChild(nodeLayer);

    placedLinks.forEach(({ parent, child }) => {
      const x1 = parent.x + NODE_W;
      const y1 = parent.y + NODE_H / 2;
      const x2 = child.x;
      const y2 = child.y + NODE_H / 2;
      const midX = (x1 + x2) / 2;
      const d = 'M ' + x1 + ' ' + y1 + ' C ' + midX + ' ' + y1 + ', ' + midX + ' ' + y2 + ', ' + x2 + ' ' + y2;
      linkLayer.appendChild(svgEl('path', { class: 'tree-link', d }));
    });

    placedNodes.forEach(({ node, x, y, isExpanded }) => {
      const isDir = node.type === 'directory';
      const isSelected = node.id === state.selectedId;
      const isOut = outSet.has(node.id);
      const isIn = inSet.has(node.id);

      let cls = 'tree-node' + (isDir ? ' is-dir' : '');
      if (isSelected) cls += ' selected';
      else if (isOut) cls += ' related-out';
      else if (isIn) cls += ' related-in';

      const g = svgEl('g', {
        class: cls,
        transform: 'translate(' + x + ',' + y + ')',
      });

      g.addEventListener('click', () => {
        if (isDir && node.id !== '.') {
          if (state.expanded.has(node.id)) state.expanded.delete(node.id);
          else state.expanded.add(node.id);
        }
        state.selectedId = node.id;
        renderAll();
      });

      g.appendChild(svgEl('rect', {
        class: 'tree-node-bg',
        x: 0,
        y: 0,
        width: NODE_W,
        height: NODE_H,
        rx: 6,
        ry: 6,
      }));

      // Color bar on left edge
      g.appendChild(svgEl('rect', {
        x: 0,
        y: 0,
        width: 4,
        height: NODE_H,
        rx: 2,
        fill: CAT_COLORS[node.category] || CAT_COLORS.other,
      }));

      const rawLabel = isDir ? (isExpanded ? '▾ ' : '▸ ') + node.name + '/' : node.name;
      const maxChars = isDir ? 18 : 19;
      const shortLabel = rawLabel.length > maxChars ? rawLabel.slice(0, maxChars - 1) + '…' : rawLabel;

      g.appendChild(svgEl('text', {
        class: 'tree-label',
        x: 10,
        y: 14.5,
      }, shortLabel));

      let badge = '';
      if (isDir) {
        badge = isExpanded ? String(node.fileCount) : '+' + node.fileCount;
      } else if (node.codeLines > 0) {
        badge = node.codeLines + 'L';
      } else {
        badge = formatBytes(node.size);
      }

      g.appendChild(svgEl('text', {
        class: 'tree-meta',
        x: NODE_W - 6,
        y: 14.5,
        'text-anchor': 'end',
      }, badge));

      const tooltip = node.path + (isDir
        ? ' (' + node.fileCount + ' files, ' + formatNum(node.codeLines) + ' LOC)'
        : ' (' + (node.codeLines > 0 ? node.codeLines + ' LOC, ' : '') + formatBytes(node.size) + ')');
      g.appendChild(svgEl('title', {}, tooltip));

      nodeLayer.appendChild(g);
    });

    document.getElementById('statusLine').textContent =
      'Showing ' + placedNodes.length + ' visible nodes in hierarchy tree';
  }

  // View 2: Interactive Treemap
  function nodeMetric(node) {
    if (state.treemapMetric === 'size') return Math.max(node.size || 0, 1);
    if (state.treemapMetric === 'fileCount') return node.type === 'directory' ? Math.max(node.fileCount, 1) : 1;
    // codeLines fallback to tiny weight so non-code items still remain inspectable when drilled in
    return node.codeLines > 0 ? node.codeLines : 0;
  }

  function layoutBinaryTreemap(items, x, y, w, h, out) {
    if (items.length === 0 || w <= 0 || h <= 0) return;
    if (items.length === 1) {
      out.push({ item: items[0], x, y, w, h });
      return;
    }

    const total = items.reduce((sum, it) => sum + it.value, 0);
    if (total <= 0) return;

    let acc = 0;
    let splitIdx = 1;
    for (let i = 0; i < items.length - 1; i += 1) {
      acc += items[i].value;
      splitIdx = i + 1;
      if (acc >= total / 2) break;
    }

    const left = items.slice(0, splitIdx);
    const right = items.slice(splitIdx);
    const leftSum = left.reduce((s, it) => s + it.value, 0);
    const ratio = leftSum / total;

    if (w >= h) {
      const lw = w * ratio;
      layoutBinaryTreemap(left, x, y, lw, h, out);
      layoutBinaryTreemap(right, x + lw, y, w - lw, h, out);
    } else {
      const lh = h * ratio;
      layoutBinaryTreemap(left, x, y, w, lh, out);
      layoutBinaryTreemap(right, x, y + lh, w, h - lh, out);
    }
  }

  function renderTreemap() {
    const stage = document.getElementById('treemapStage');
    const crumbs = document.getElementById('treemapCrumbs');
    stage.innerHTML = '';
    crumbs.innerHTML = '';

    let root = nodeById.get(state.treemapRootId) || DATA.tree;
    if (root.type !== 'directory') {
      root = parentById.get(root.id) || DATA.tree;
      state.treemapRootId = root.id;
    }

    // Build breadcrumb chain
    const chain = [];
    let curr = root;
    while (curr) {
      chain.unshift(curr);
      curr = parentById.get(curr.id);
    }

    chain.forEach((node, idx) => {
      if (idx > 0) crumbs.appendChild(el('span', { className: 'crumb-sep' }, '/'));
      crumbs.appendChild(el('button', {
        className: 'crumb-btn',
        type: 'button',
        onClick: () => {
          state.treemapRootId = node.id;
          state.selectedId = node.id;
          renderAll();
        },
      }, node.name));
    });

    const filteredChildren = (root.children || [])
      .filter((c) => matchesFilter(c))
      .map((c) => ({ node: c, value: nodeMetric(c) }))
      .filter((it) => it.value > 0)
      .sort((a, b) => b.value - a.value);

    if (filteredChildren.length === 0) {
      stage.appendChild(el('div', {
        style: { padding: '24px', color: 'var(--v-muted)', textAlign: 'center' },
      }, 'No items with non-zero ' + state.treemapMetric + ' in this directory. Try switching metric to Disk Size or Files.'));
      document.getElementById('statusLine').textContent = '0 treemap items in ' + root.path;
      return;
    }

    const rectW = stage.clientWidth || 680;
    const rectH = stage.clientHeight || 360;
    const rects = [];
    layoutBinaryTreemap(filteredChildren, 4, 4, rectW - 8, rectH - 8, rects);

    rects.forEach(({ item, x, y, w, h }) => {
      const node = item.node;
      const isDir = node.type === 'directory';
      const color = CAT_COLORS[node.category] || CAT_COLORS.other;

      const metricLabel = state.treemapMetric === 'size'
        ? formatBytes(node.size)
        : state.treemapMetric === 'fileCount'
          ? (isDir ? node.fileCount + ' files' : '1 file')
          : formatNum(node.codeLines) + ' LOC';

      const tile = el('div', {
        className: 'tm-tile' + (node.id === state.selectedId ? ' selected' : ''),
        title: node.path + ' — ' + metricLabel,
        style: {
          left: x.toFixed(1) + 'px',
          top: y.toFixed(1) + 'px',
          width: Math.max(w - 2, 2).toFixed(1) + 'px',
          height: Math.max(h - 2, 2).toFixed(1) + 'px',
          background: color,
          opacity: isDir ? '0.92' : '0.78',
        },
        onClick: () => {
          state.selectedId = node.id;
          if (isDir && node.children && node.children.length > 0) {
            state.treemapRootId = node.id;
          }
          renderAll();
        },
      });

      if (w >= 46 && h >= 24) {
        tile.appendChild(el('div', { className: 'tm-title' }, isDir ? node.name + '/' : node.name));
      }
      if (w >= 54 && h >= 42) {
        tile.appendChild(el('div', { className: 'tm-sub' }, metricLabel));
      }

      stage.appendChild(tile);
    });

    document.getElementById('statusLine').textContent =
      'Treemap of ' + root.path + ' (' + filteredChildren.length + ' items by ' + state.treemapMetric + ')';
  }

  // View 3: Explorer & Architecture Overview
  function renderArch() {
    const expBox = document.getElementById('explorerBox');
    const cardsBox = document.getElementById('archCards');
    expBox.innerHTML = '';
    cardsBox.innerHTML = '';

    const hasSearch = state.search.trim().length > 0;
    let shown = 0;

    function addRows(node, depth) {
      if (!matchesFilter(node)) return;
      shown += 1;
      const isDir = node.type === 'directory';
      const isOpen = isDir && (hasSearch || state.category !== 'all' || state.expanded.has(node.id));

      const row = el('div', {
        className: 'exp-row' + (isDir ? ' exp-dir' : '') + (node.id === state.selectedId ? ' selected' : ''),
        style: { paddingLeft: (depth * 14 + 6) + 'px' },
        onClick: () => {
          if (isDir && node.id !== '.') {
            if (state.expanded.has(node.id)) state.expanded.delete(node.id);
            else state.expanded.add(node.id);
          }
          state.selectedId = node.id;
          renderAll();
        },
      });

      row.appendChild(el('span', {
        className: 'dot',
        style: { background: CAT_COLORS[node.category] || CAT_COLORS.other },
      }));

      const prefix = isDir ? (isOpen ? '▾ ' : '▸ ') : '';
      row.appendChild(el('span', { className: 'exp-name' }, prefix + node.name + (isDir ? '/' : '')));

      const badgeText = isDir
        ? node.fileCount + 'f · ' + node.codeLines + 'L'
        : (node.codeLines > 0 ? node.codeLines + 'L' : formatBytes(node.size));
      row.appendChild(el('span', { className: 'exp-badge' }, badgeText));
      expBox.appendChild(row);

      if (isDir && isOpen && node.children) {
        node.children.forEach((child) => addRows(child, depth + 1));
      }
    }

    addRows(DATA.tree, 0);

    // Architecture Card 1: Frontend Navigation Screens
    if (DATA.summary.screens.length > 0) {
      const card = el('div', { className: 'mini-card' });
      card.appendChild(el('div', { className: 'mini-title' }, 'Frontend Screens (' + DATA.summary.screens.length + ')'));
      DATA.summary.screens.forEach((scr) => {
        const row = el('div', {
          className: 'route-row',
          onClick: () => selectNode(scr.file, true),
        });
        row.appendChild(el('span', { className: 'mono' }, scr.name));
        row.appendChild(el('span', { className: 'exp-badge' }, scr.component));
        card.appendChild(row);
      });
      cardsBox.appendChild(card);
    }

    // Architecture Card 2: Backend API Routes
    if (DATA.summary.routes.length > 0) {
      const card = el('div', { className: 'mini-card' });
      card.appendChild(el('div', { className: 'mini-title' }, 'Backend API Routes (' + DATA.summary.routes.length + ')'));
      DATA.summary.routes.forEach((r) => {
        const row = el('div', {
          className: 'route-row',
          onClick: () => selectNode(r.file, true),
        });
        const left = el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } });
        left.appendChild(el('span', { className: 'method-tag' }, r.method));
        left.appendChild(el('span', { className: 'mono' }, r.path));
        row.appendChild(left);
        row.appendChild(el('span', { className: 'exp-badge' }, r.file));
        card.appendChild(row);
      });
      cardsBox.appendChild(card);
    }

    // Architecture Card 3: Most Depended-On Modules
    if (DATA.summary.topHubs.length > 0) {
      const card = el('div', { className: 'mini-card' });
      card.appendChild(el('div', { className: 'mini-title' }, 'Top Imported Modules'));
      const maxCount = Math.max(...DATA.summary.topHubs.map((h) => h.importedByCount), 1);
      DATA.summary.topHubs.slice(0, 7).forEach((hub) => {
        const row = el('div', {
          className: 'hub-row',
          onClick: () => selectNode(hub.path, true),
        });
        row.appendChild(el('span', { className: 'exp-name' }, hub.path));
        const barWrap = el('div', { className: 'hub-bar-wrap' });
        barWrap.appendChild(el('div', {
          className: 'hub-bar',
          style: {
            width: ((hub.importedByCount / maxCount) * 100).toFixed(0) + '%',
            background: CAT_COLORS[hub.category] || CAT_COLORS.other,
          },
        }));
        row.appendChild(barWrap);
        row.appendChild(el('span', { className: 'exp-badge' }, '←' + hub.importedByCount));
        card.appendChild(row);
      });
      cardsBox.appendChild(card);
    }

    // Architecture Card 4: Unresolved Imports (if any)
    if (DATA.summary.unresolvedImports.length > 0) {
      const card = el('div', { className: 'mini-card' });
      card.appendChild(el('div', { className: 'mini-title' }, 'Unresolved Local Imports'));
      DATA.summary.unresolvedImports.forEach((u) => {
        const row = el('div', {
          className: 'route-row',
          onClick: () => selectNode(u.file, true),
        });
        row.appendChild(el('span', { className: 'exp-name' }, u.file));
        row.appendChild(el('span', { className: 'chip warn' }, u.specifier));
        card.appendChild(row);
      });
      cardsBox.appendChild(card);
    }

    document.getElementById('statusLine').textContent =
      'Explorer showing ' + shown + ' entries';
  }

  // Bottom Detail Inspector
  function renderInspector() {
    const box = document.getElementById('inspector');
    box.innerHTML = '';

    const node = nodeById.get(state.selectedId) || DATA.tree;
    const isDir = node.type === 'directory';

    const head = el('div', { className: 'inspector-head' });
    const titleWrap = el('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } });
    titleWrap.appendChild(el('span', {
      className: 'dot',
      style: { width: '10px', height: '10px', background: CAT_COLORS[node.category] || CAT_COLORS.other },
    }));
    titleWrap.appendChild(el('span', { className: 'inspector-path' }, node.path + (isDir ? '/' : '')));
    head.appendChild(titleWrap);

    const stats = el('div', { className: 'inspector-stats' });
    stats.appendChild(el('span', { className: 'stat-pill' }, CAT_LABELS[node.category] || node.category));
    if (isDir) {
      stats.appendChild(el('span', { className: 'stat-pill' }, node.fileCount + ' files'));
      stats.appendChild(el('span', { className: 'stat-pill' }, node.dirCount + ' subdirs'));
    }
    if (node.codeLines > 0) {
      stats.appendChild(el('span', { className: 'stat-pill' }, formatNum(node.codeLines) + ' LOC'));
    }
    stats.appendChild(el('span', { className: 'stat-pill' }, formatBytes(node.size)));
    head.appendChild(stats);
    box.appendChild(head);

    if (isDir) {
      const childCols = el('div', { className: 'dep-group' });
      childCols.appendChild(el('div', { className: 'dep-label' }, 'Direct Children (' + (node.children || []).length + ')'));
      const chips = el('div', { className: 'chip-list' });
      (node.children || []).slice(0, 24).forEach((child) => {
        const chip = el('button', {
          className: 'chip clickable',
          type: 'button',
          onClick: () => selectNode(child.id, true),
        });
        chip.appendChild(el('span', {
          className: 'dot',
          style: { width: '6px', height: '6px', background: CAT_COLORS[child.category] || CAT_COLORS.other },
        }));
        chip.appendChild(document.createTextNode(child.name + (child.type === 'directory' ? '/' : '')));
        chips.appendChild(chip);
      });
      if ((node.children || []).length > 24) {
        chips.appendChild(el('span', { className: 'empty-note' }, '+' + (node.children.length - 24) + ' more'));
      }
      childCols.appendChild(chips);
      box.appendChild(childCols);
      return;
    }

    // File Details: Imports & Imported By
    const cols = el('div', { className: 'dep-columns' });

    const outCol = el('div', { className: 'dep-group' });
    outCol.appendChild(el('div', { className: 'dep-label' }, 'Imports → (' + (node.imports || []).length + ' internal)'));
    const outChips = el('div', { className: 'chip-list' });
    if (node.imports && node.imports.length > 0) {
      node.imports.forEach((targetId) => {
        outChips.appendChild(el('button', {
          className: 'chip clickable',
          type: 'button',
          onClick: () => selectNode(targetId, true),
        }, targetId));
      });
    } else {
      outChips.appendChild(el('span', { className: 'empty-note' }, 'No internal imports'));
    }
    (node.unresolvedImports || []).forEach((spec) => {
      outChips.appendChild(el('span', { className: 'chip warn', title: 'Unresolved local import' }, '! ' + spec));
    });
    outCol.appendChild(outChips);

    const inCol = el('div', { className: 'dep-group' });
    inCol.appendChild(el('div', { className: 'dep-label' }, 'Imported By ← (' + (node.importedBy || []).length + ')'));
    const inChips = el('div', { className: 'chip-list' });
    if (node.importedBy && node.importedBy.length > 0) {
      node.importedBy.forEach((srcId) => {
        inChips.appendChild(el('button', {
          className: 'chip clickable',
          type: 'button',
          onClick: () => selectNode(srcId, true),
        }, srcId));
      });
    } else {
      inChips.appendChild(el('span', { className: 'empty-note' }, 'Not imported by other project files'));
    }
    inCol.appendChild(inChips);

    cols.appendChild(outCol);
    cols.appendChild(inCol);
    box.appendChild(cols);

    // Exports & External packages row
    if ((node.exports && node.exports.length > 0) || (node.externalImports && node.externalImports.length > 0)) {
      const metaCols = el('div', { className: 'dep-columns' });

      const expCol = el('div', { className: 'dep-group' });
      expCol.appendChild(el('div', { className: 'dep-label' }, 'Exports (' + (node.exports || []).length + ')'));
      const expChips = el('div', { className: 'chip-list' });
      if (node.exports && node.exports.length > 0) {
        node.exports.forEach((eName) => expChips.appendChild(el('span', { className: 'chip' }, eName)));
      } else {
        expChips.appendChild(el('span', { className: 'empty-note' }, 'None detected'));
      }
      expCol.appendChild(expChips);

      const extCol = el('div', { className: 'dep-group' });
      extCol.appendChild(el('div', { className: 'dep-label' }, 'External Packages (' + (node.externalImports || []).length + ')'));
      const extChips = el('div', { className: 'chip-list' });
      if (node.externalImports && node.externalImports.length > 0) {
        node.externalImports.forEach((pkg) => extChips.appendChild(el('span', { className: 'chip' }, pkg)));
      } else {
        extChips.appendChild(el('span', { className: 'empty-note' }, 'None'));
      }
      extCol.appendChild(extChips);

      metaCols.appendChild(expCol);
      metaCols.appendChild(extCol);
      box.appendChild(metaCols);
    }
  }

  function renderAll() {
    renderFilters();

    document.getElementById('viewTree').classList.toggle('hidden', state.view !== 'tree');
    document.getElementById('viewTreemap').classList.toggle('hidden', state.view !== 'treemap');
    document.getElementById('viewArch').classList.toggle('hidden', state.view !== 'arch');

    document.getElementById('treeActions').classList.toggle('hidden', state.view !== 'tree');
    document.getElementById('treemapActions').classList.toggle('hidden', state.view !== 'treemap');

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      const active = btn.getAttribute('data-view') === state.view;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    document.querySelectorAll('[data-metric]').forEach((btn) => {
      const active = btn.getAttribute('data-metric') === state.treemapMetric;
      btn.style.borderColor = active ? 'var(--v-primary)' : '';
    });

    document.getElementById('btnZoomReset').textContent = Math.round(state.zoom * 100) + '%';

    if (state.view === 'tree') renderTree();
    else if (state.view === 'treemap') renderTreemap();
    else renderArch();

    renderInspector();
  }

  // Event wiring
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.view = btn.getAttribute('data-view');
      renderAll();
    });
  });

  document.getElementById('searchInput').addEventListener('input', (e) => {
    state.search = e.target.value;
    renderAll();
  });

  document.getElementById('btnExpandAll').addEventListener('click', () => {
    nodeById.forEach((n) => {
      if (n.type === 'directory') state.expanded.add(n.id);
    });
    renderAll();
  });

  document.getElementById('btnCollapseDirs').addEventListener('click', () => {
    state.expanded = defaultExpandedSet();
    state.zoom = 1;
    renderAll();
  });

  document.getElementById('btnZoomIn').addEventListener('click', () => {
    state.zoom = Math.min(2, Math.round((state.zoom + 0.15) * 100) / 100);
    renderAll();
  });

  document.getElementById('btnZoomOut').addEventListener('click', () => {
    state.zoom = Math.max(0.55, Math.round((state.zoom - 0.15) * 100) / 100);
    renderAll();
  });

  document.getElementById('btnZoomReset').addEventListener('click', () => {
    state.zoom = 1;
    renderAll();
  });

  document.querySelectorAll('[data-metric]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.treemapMetric = btn.getAttribute('data-metric');
      renderAll();
    });
  });

  window.addEventListener('resize', () => {
    if (state.view === 'treemap') renderTreemap();
  });

  renderKpis();
  renderAll();
})();
</script>
</body>
</html>
`;
}

module.exports = {
  renderHtml,
  serializeForScript,
};
