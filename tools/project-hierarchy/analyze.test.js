const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { analyzeProject, formatAsciiTree } = require('./analyze');
const { renderHtml, serializeForScript } = require('./renderHtml');
const { run } = require('./generate');

const REPO_ROOT = path.resolve(__dirname, '..', '..');

test('analyzeProject builds complete hierarchy and resolves babel aliases for cue', () => {
  const result = analyzeProject(REPO_ROOT, {
    excludePaths: ['tools/project-hierarchy/hierarchy.html'],
  });

  assert.equal(result.projectName, 'cue');
  assert.ok(result.summary.totalFiles > 40, 'should discover repository files');
  assert.ok(result.summary.totalDirs >= 8, 'should discover project directories');
  assert.ok(result.summary.codeLines > 500, 'should count source code lines');

  const rootNames = result.tree.children.map((c) => c.name);
  assert.ok(!rootNames.includes('.git'), 'should ignore .git file in worktrees');

  // Verify backend routes detection
  const routePaths = result.summary.routes.map((r) => `${r.method} ${r.path}`);
  assert.ok(routePaths.includes('GET /closestStores'));
  assert.ok(routePaths.includes('POST /joinWaitlist'));
  assert.ok(routePaths.includes('POST /rateStore'));

  // Verify frontend navigation screen detection
  const screenNames = result.summary.screens.map((s) => s.name);
  assert.deepEqual(screenNames, ['Map', 'Confirmation', 'Countdown', 'Donation', 'Rating']);

  // Verify Babel alias resolution (@components/StoreMarker, @utils/location)
  const edges = new Set(result.edges.map((e) => `${e.source}->${e.target}`));
  assert.ok(edges.has('frontend/screens/Maps.jsx->frontend/components/StoreMarker.jsx'));
  assert.ok(edges.has('frontend/screens/Maps.jsx->frontend/utils/location.js'));
  assert.ok(edges.has('backend/index.js->backend/controllers/index.js'));
  assert.ok(edges.has('backend/controllers/stores.js->backend/main/index.js'));
});

test('formatAsciiTree produces readable nested tree output', () => {
  const result = analyzeProject(REPO_ROOT, {
    excludePaths: ['tools/project-hierarchy/hierarchy.html'],
  });
  const ascii = formatAsciiTree(result.tree, { maxDepth: 2 });

  assert.ok(ascii.includes('cue/'));
  assert.ok(ascii.includes('frontend/'));
  assert.ok(ascii.includes('backend/'));
  assert.ok(ascii.includes('components/'));
});

test('serializeForScript escapes closing script tags safely', () => {
  const serialized = serializeForScript({ text: '</script><img src=x>' });
  assert.ok(!serialized.includes('</script>'));
  assert.ok(serialized.includes('\\u003c/script\\u003e'));
});

test('renderHtml generates self-contained HTML visualizer', () => {
  const result = analyzeProject(REPO_ROOT, {
    excludePaths: ['tools/project-hierarchy/hierarchy.html'],
  });
  const html = renderHtml(result);

  assert.ok(html.startsWith('<!DOCTYPE html>'));
  assert.ok(html.includes('id="hierarchy-data"'));
  assert.ok(html.includes('id="treeSvg"'));
  assert.ok(html.includes('id="treemapStage"'));
  assert.ok(html.includes('frontend/App.jsx'));
});

test('CLI run writes HTML and JSON to custom paths', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cue-viz-'));
  const outHtml = path.join(tmpDir, 'out.html');
  const outJson = path.join(tmpDir, 'out.json');

  try {
    run(['--root', REPO_ROOT, '--out', outHtml, '--json', outJson]);
    assert.ok(fs.existsSync(outHtml));
    assert.ok(fs.existsSync(outJson));

    const parsed = JSON.parse(fs.readFileSync(outJson, 'utf8'));
    assert.equal(parsed.projectName, 'cue');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
