const fs = require('fs');
const path = require('path');

const DEFAULT_IGNORE_DIRS = new Set([
  '.git',
  'node_modules',
  '.expo',
  'dist',
  'build',
  '.next',
  'coverage',
  '.cache',
  'android',
  'ios',
]);

const DEFAULT_EXCLUDE_PATHS = new Set([
  'tools/project-hierarchy/hierarchy.html',
]);

const DEFAULT_IGNORE_FILES = new Set([
  '.git',
  '.DS_Store',
  'Thumbs.db',
]);

const LOCKFILES = new Set([
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
]);

const CODE_EXTENSIONS = new Set([
  '.js',
  '.jsx',
  '.ts',
  '.tsx',
  '.mjs',
  '.cjs',
  '.py',
  '.css',
  '.scss',
  '.html',
  '.sql',
  '.sh',
]);

const TEXT_EXTENSIONS = new Set([
  ...CODE_EXTENSIONS,
  '.json',
  '.md',
  '.txt',
  '.yaml',
  '.yml',
  '.toml',
  '.xml',
  '.svg',
]);

const ASSET_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.svg',
  '.otf',
  '.ttf',
  '.woff',
  '.woff2',
  '.mp3',
  '.mp4',
  '.wav',
]);

const JS_EXTENSIONS = new Set(['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs']);
const RESOLVE_EXTENSIONS = ['', '.js', '.jsx', '.ts', '.tsx', '.json', '.mjs', '.cjs'];

function toPosix(filePath) {
  return filePath.split(path.sep).join('/');
}

function classifyCategory(relPath, ext, isDir) {
  const parts = relPath.split('/').filter(Boolean);
  const top = parts[0] || '';
  const name = parts[parts.length - 1] || '';

  if (top === 'tools') return 'tools';
  if (top === 'backend') return 'backend';
  if (top === 'frontend') {
    if (parts[1] === 'assets' || (!isDir && ASSET_EXTENSIONS.has(ext))) {
      return 'assets';
    }
    return 'frontend';
  }
  if (!isDir && ASSET_EXTENSIONS.has(ext)) return 'assets';
  if (
    !isDir &&
    (LOCKFILES.has(name) ||
      name.startsWith('.') ||
      name === 'package.json' ||
      ext === '.json' ||
      ext === '.yaml' ||
      ext === '.yml' ||
      name.endsWith('.config.js'))
  ) {
    return 'config';
  }
  return 'other';
}

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:\\])\/\/.*$/gm, '$1');
}

function extractBabelAliases(rootDir, allFiles) {
  const aliasConfigs = [];

  for (const relPath of allFiles) {
    if (path.posix.basename(relPath) !== 'babel.config.js') continue;
    const absPath = path.join(rootDir, relPath);
    const baseDir = path.posix.dirname(relPath);
    let content;
    try {
      content = fs.readFileSync(absPath, 'utf8');
    } catch (err) {
      continue;
    }

    const aliasBlockMatch = content.match(/alias\s*:\s*\{([\s\S]*?)\}/);
    if (!aliasBlockMatch) continue;

    const aliases = {};
    const entryRegex = /['"]([^'"]+)['"]\s*:\s*['"]([^'"]+)['"]/g;
    let match = entryRegex.exec(aliasBlockMatch[1]);
    while (match !== null) {
      aliases[match[1]] = match[2];
      match = entryRegex.exec(aliasBlockMatch[1]);
    }

    if (Object.keys(aliases).length > 0) {
      aliasConfigs.push({
        baseDir: baseDir === '.' ? '' : baseDir,
        aliases,
      });
    }
  }

  return aliasConfigs;
}

function resolveImportTarget(specifier, importerRelPath, fileSet, aliasConfigs) {
  const importerDir = path.posix.dirname(importerRelPath);

  const tryCandidates = (candidateBase) => {
    const normalized = path.posix.normalize(candidateBase);
    for (const ext of RESOLVE_EXTENSIONS) {
      const candidate = normalized + ext;
      if (fileSet.has(candidate)) {
        return candidate;
      }
    }
    for (const idxExt of ['.js', '.jsx', '.ts', '.tsx']) {
      const idxCandidate = path.posix.join(normalized, `index${idxExt}`);
      if (fileSet.has(idxCandidate)) {
        return idxCandidate;
      }
    }
    return null;
  };

  if (specifier.startsWith('.')) {
    const joined = importerDir === '.' ? specifier : path.posix.join(importerDir, specifier);
    const resolved = tryCandidates(joined);
    if (resolved) {
      return { kind: 'internal', target: resolved, specifier };
    }
    return { kind: 'unresolved', target: null, specifier };
  }

  for (const cfg of aliasConfigs) {
    const inScope =
      cfg.baseDir === '' ||
      importerRelPath === cfg.baseDir ||
      importerRelPath.startsWith(`${cfg.baseDir}/`);
    if (!inScope) continue;

    for (const [aliasKey, aliasTarget] of Object.entries(cfg.aliases)) {
      if (specifier === aliasKey || specifier.startsWith(`${aliasKey}/`)) {
        const rest = specifier.slice(aliasKey.length);
        const mappedBase = path.posix.join(cfg.baseDir, aliasTarget, rest);
        const resolved = tryCandidates(mappedBase);
        if (resolved) {
          return { kind: 'internal', target: resolved, specifier };
        }
        return { kind: 'unresolved', target: null, specifier };
      }
    }
  }

  // External package name (supports scoped packages like @react-navigation/native)
  const parts = specifier.split('/');
  const pkgName = specifier.startsWith('@') && parts.length >= 2 ? `${parts[0]}/${parts[1]}` : parts[0];
  return { kind: 'external', target: pkgName, specifier };
}

function parseJsMetadata(content) {
  const cleaned = stripComments(content);
  const specifiers = new Set();

  const importPatterns = [
    /\bimport\s+(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g,
    /\bexport\s+(?:\*|\{[\s\S]*?\})\s+from\s+['"]([^'"]+)['"]/g,
    /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  ];

  for (const regex of importPatterns) {
    let match = regex.exec(cleaned);
    while (match !== null) {
      if (match[1]) specifiers.add(match[1]);
      match = regex.exec(cleaned);
    }
  }

  const exportsList = new Set();
  const exportPatterns = [
    /\bexport\s+default\s+(?:async\s+)?(?:class|function)\s+([A-Za-z0-9_$]+)/g,
    /\bexport\s+(?:async\s+)?(?:function|class|const|let|var)\s+([A-Za-z0-9_$]+)/g,
    /\bexports\.([A-Za-z0-9_$]+)\s*=/g,
  ];

  for (const regex of exportPatterns) {
    let match = regex.exec(cleaned);
    while (match !== null) {
      if (match[1]) exportsList.add(match[1]);
      match = regex.exec(cleaned);
    }
  }

  if (/\bexport\s+default\b/.test(cleaned) && exportsList.size === 0) {
    exportsList.add('default');
  }

  const cjsBlock = cleaned.match(/module\.exports\s*=\s*\{([\s\S]*?)\}/);
  if (cjsBlock) {
    const items = cjsBlock[1].split(',');
    for (const raw of items) {
      const key = raw.trim().split(/[:\s]/)[0];
      if (key && /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key)) {
        exportsList.add(key);
      }
    }
  }

  const routes = [];
  const routeRegex = /\b(?:app|router)\.(get|post|put|patch|delete)\s*\(\s*['"]([^'"]+)['"]/g;
  let routeMatch = routeRegex.exec(cleaned);
  while (routeMatch !== null) {
    routes.push({
      method: routeMatch[1].toUpperCase(),
      path: routeMatch[2],
    });
    routeMatch = routeRegex.exec(cleaned);
  }

  const screens = [];
  const screenRegex = /<[\w.]*Screen\b[^>]*\bname\s*=\s*['"]([^'"]+)['"][^>]*\bcomponent\s*=\s*\{([^}]+)\}/g;
  let screenMatch = screenRegex.exec(cleaned);
  while (screenMatch !== null) {
    screens.push({
      name: screenMatch[1],
      component: screenMatch[2].trim(),
    });
    screenMatch = screenRegex.exec(cleaned);
  }

  const apiCalls = [];
  const axiosRegex = /\baxios\.(get|post|put|patch|delete)\s*\(\s*['"`]([^'"`]+)['"`]/g;
  let axiosMatch = axiosRegex.exec(cleaned);
  while (axiosMatch !== null) {
    apiCalls.push({
      method: axiosMatch[1].toUpperCase(),
      url: axiosMatch[2],
    });
    axiosMatch = axiosRegex.exec(cleaned);
  }

  return {
    specifiers: Array.from(specifiers),
    exports: Array.from(exportsList),
    routes,
    screens,
    apiCalls,
  };
}

function analyzeProject(rootDir, options = {}) {
  const absRoot = path.resolve(rootDir);
  const ignoreDirs = new Set([...DEFAULT_IGNORE_DIRS, ...(options.ignoreDirs || [])]);
  const ignoreFiles = new Set([...DEFAULT_IGNORE_FILES, ...(options.ignoreFiles || [])]);
  const excludePaths = new Set([
    ...DEFAULT_EXCLUDE_PATHS,
    ...(options.excludePaths || []).map((p) => toPosix(p)),
  ]);

  let projectName = path.basename(absRoot);
  const pkgPath = path.join(absRoot, 'package.json');
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      if (pkg.name) projectName = pkg.name;
    } catch (err) {
      // Fallback to directory name
    }
  }

  const fileNodes = new Map();
  const allFilePaths = [];

  function walk(currentAbs, currentRel, depth) {
    const name = currentRel === '' ? projectName : path.posix.basename(currentRel);
    const category = currentRel === '' ? 'root' : classifyCategory(currentRel, '', true);

    const dirNode = {
      id: currentRel || '.',
      name,
      path: currentRel || '.',
      type: 'directory',
      depth,
      category,
      size: 0,
      lines: 0,
      codeLines: 0,
      fileCount: 0,
      dirCount: 0,
      children: [],
    };

    let entries;
    try {
      entries = fs.readdirSync(currentAbs, { withFileTypes: true });
    } catch (err) {
      return dirNode;
    }

    const dirs = [];
    const files = [];

    for (const entry of entries) {
      const entryRel = currentRel ? `${currentRel}/${entry.name}` : entry.name;
      if (excludePaths.has(entryRel)) continue;

      if (entry.isDirectory()) {
        if (ignoreDirs.has(entry.name)) continue;
        dirs.push(entry);
      } else if (entry.isFile()) {
        if (ignoreFiles.has(entry.name)) continue;
        files.push(entry);
      }
    }

    dirs.sort((a, b) => a.name.localeCompare(b.name));
    files.sort((a, b) => a.name.localeCompare(b.name));

    for (const d of dirs) {
      const childRel = currentRel ? `${currentRel}/${d.name}` : d.name;
      const childAbs = path.join(currentAbs, d.name);
      const childNode = walk(childAbs, childRel, depth + 1);
      dirNode.children.push(childNode);
      dirNode.size += childNode.size;
      dirNode.lines += childNode.lines;
      dirNode.codeLines += childNode.codeLines;
      dirNode.fileCount += childNode.fileCount;
      dirNode.dirCount += childNode.dirCount + 1;
    }

    for (const f of files) {
      const childRel = currentRel ? `${currentRel}/${f.name}` : f.name;
      const childAbs = path.join(currentAbs, f.name);
      const ext = path.extname(f.name).toLowerCase();
      const isLockfile = LOCKFILES.has(f.name);
      const isText = TEXT_EXTENSIONS.has(ext) || f.name.startsWith('.');
      const isCode = CODE_EXTENSIONS.has(ext) && !isLockfile;

      let statSize = 0;
      try {
        statSize = fs.statSync(childAbs).size;
      } catch (err) {
        statSize = 0;
      }

      let lines = 0;
      let rawContent = null;
      if (isText && statSize < 2 * 1024 * 1024) {
        try {
          rawContent = fs.readFileSync(childAbs, 'utf8');
          lines = rawContent.length === 0 ? 0 : rawContent.split(/\r?\n/).length;
        } catch (err) {
          lines = 0;
        }
      }

      const fileNode = {
        id: childRel,
        name: f.name,
        path: childRel,
        type: 'file',
        depth: depth + 1,
        ext: ext || '(none)',
        category: classifyCategory(childRel, ext, false),
        isLockfile,
        size: statSize,
        lines,
        codeLines: isCode ? lines : 0,
        exports: [],
        imports: [],
        externalImports: [],
        unresolvedImports: [],
        importedBy: [],
        routes: [],
        screens: [],
        apiCalls: [],
        _rawContent: JS_EXTENSIONS.has(ext) ? rawContent : null,
      };

      fileNodes.set(childRel, fileNode);
      allFilePaths.push(childRel);
      dirNode.children.push(fileNode);
      dirNode.size += fileNode.size;
      dirNode.lines += fileNode.lines;
      dirNode.codeLines += fileNode.codeLines;
      dirNode.fileCount += 1;
    }

    return dirNode;
  }

  const tree = walk(absRoot, '', 0);
  const fileSet = new Set(allFilePaths);
  const aliasConfigs = extractBabelAliases(absRoot, allFilePaths);

  const edges = [];
  const allRoutes = [];
  const allScreens = [];
  const allApiCalls = [];
  const unresolvedList = [];

  for (const node of fileNodes.values()) {
    if (node._rawContent !== null) {
      const meta = parseJsMetadata(node._rawContent);
      node.exports = meta.exports;
      node.routes = meta.routes;
      node.screens = meta.screens;
      node.apiCalls = meta.apiCalls;

      for (const r of meta.routes) {
        allRoutes.push({ ...r, file: node.path });
      }
      for (const s of meta.screens) {
        allScreens.push({ ...s, file: node.path });
      }
      for (const c of meta.apiCalls) {
        allApiCalls.push({ ...c, file: node.path });
      }

      const seenInternal = new Set();
      const seenExternal = new Set();

      for (const spec of meta.specifiers) {
        const resolved = resolveImportTarget(spec, node.path, fileSet, aliasConfigs);
        if (resolved.kind === 'internal') {
          if (!seenInternal.has(resolved.target) && resolved.target !== node.path) {
            seenInternal.add(resolved.target);
            node.imports.push(resolved.target);
            edges.push({
              source: node.path,
              target: resolved.target,
              specifier: resolved.specifier,
            });
            const targetNode = fileNodes.get(resolved.target);
            if (targetNode) {
              targetNode.importedBy.push(node.path);
            }
          }
        } else if (resolved.kind === 'external') {
          if (!seenExternal.has(resolved.target)) {
            seenExternal.add(resolved.target);
            node.externalImports.push(resolved.target);
          }
        } else {
          node.unresolvedImports.push(resolved.specifier);
          unresolvedList.push({ file: node.path, specifier: resolved.specifier });
        }
      }
    }
    delete node._rawContent;
  }

  const byCategory = {};
  const byExtension = {};

  for (const node of fileNodes.values()) {
    if (!byCategory[node.category]) {
      byCategory[node.category] = { category: node.category, files: 0, codeLines: 0, size: 0 };
    }
    byCategory[node.category].files += 1;
    byCategory[node.category].codeLines += node.codeLines;
    byCategory[node.category].size += node.size;

    const extKey = node.ext;
    if (!byExtension[extKey]) {
      byExtension[extKey] = { ext: extKey, files: 0, codeLines: 0, size: 0 };
    }
    byExtension[extKey].files += 1;
    byExtension[extKey].codeLines += node.codeLines;
    byExtension[extKey].size += node.size;
  }

  const topHubs = Array.from(fileNodes.values())
    .filter((n) => n.importedBy.length > 0)
    .sort((a, b) => b.importedBy.length - a.importedBy.length || a.path.localeCompare(b.path))
    .slice(0, 10)
    .map((n) => ({
      path: n.path,
      category: n.category,
      importedByCount: n.importedBy.length,
      importsCount: n.imports.length,
    }));

  return {
    projectName,
    generatedAt: new Date().toISOString(),
    summary: {
      totalFiles: tree.fileCount,
      totalDirs: tree.dirCount,
      totalSize: tree.size,
      totalLines: tree.lines,
      codeLines: tree.codeLines,
      totalInternalEdges: edges.length,
      unresolvedCount: unresolvedList.length,
      byCategory: Object.values(byCategory).sort((a, b) => b.files - a.files),
      byExtension: Object.values(byExtension).sort((a, b) => b.files - a.files),
      topHubs,
      routes: allRoutes,
      screens: allScreens,
      apiCalls: allApiCalls,
      unresolvedImports: unresolvedList,
    },
    aliases: aliasConfigs,
    edges,
    tree,
  };
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatAsciiTree(node, options = {}) {
  const maxDepth = typeof options.maxDepth === 'number' ? options.maxDepth : Infinity;
  const lines = [];

  function renderNode(current, prefix, isLast, isRoot) {
    const connector = isRoot ? '' : isLast ? '└── ' : '├── ';
    if (current.type === 'directory') {
      const meta = ` (${current.fileCount} files, ${current.codeLines} LOC)`;
      lines.push(`${prefix}${connector}${current.name}/${meta}`);
      if (current.depth >= maxDepth) return;
      const nextPrefix = isRoot ? '' : prefix + (isLast ? '    ' : '│   ');
      current.children.forEach((child, idx) => {
        renderNode(child, nextPrefix, idx === current.children.length - 1, false);
      });
    } else {
      const infoParts = [];
      if (current.codeLines > 0) infoParts.push(`${current.codeLines} LOC`);
      else infoParts.push(formatBytes(current.size));
      if (current.imports.length > 0) infoParts.push(`${current.imports.length}→`);
      if (current.importedBy.length > 0) infoParts.push(`←${current.importedBy.length}`);
      const meta = infoParts.length > 0 ? ` [${infoParts.join(', ')}]` : '';
      lines.push(`${prefix}${connector}${current.name}${meta}`);
    }
  }

  renderNode(node, '', true, true);
  return lines.join('\n');
}

module.exports = {
  analyzeProject,
  formatAsciiTree,
  formatBytes,
  classifyCategory,
  parseJsMetadata,
};
