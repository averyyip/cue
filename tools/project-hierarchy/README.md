# Project Hierarchy Visualizer

Zero-dependency tool that analyzes the repository structure, Babel module aliases, internal/external imports, React Navigation screens, and Express routes, then outputs an interactive HTML visualizer or an ASCII tree.

## Quick Start

```bash
# Generate the self-contained interactive HTML visualizer
npm run visualize

# Generate and serve it locally at http://127.0.0.1:4173
npm run visualize:serve

# Print an ASCII hierarchy tree to the terminal
npm run visualize:tree
```

## CLI Options

```bash
node tools/project-hierarchy/generate.js [options]
```

- `--root <dir>`: Project root directory to scan (default: current working directory)
- `--out, -o <file>`: Output HTML path (default: `tools/project-hierarchy/hierarchy.html`)
- `--json <file>`: Also export raw JSON analysis data
- `--ascii`: Print an ASCII tree to stdout instead of generating HTML
- `--depth <n>`: Limit max depth for `--ascii` output
- `--serve [port]`: Start a local HTTP server after generating (default port: `4173`)

## Interactive Views

1. **Hierarchy Tree**: Collapsible horizontal SVG tree with layer color-coding, zoom controls, search, and dependency highlighting when a file is selected.
2. **Treemap**: Proportional directory/file breakdown by Code LOC, Disk Size, or File Count with breadcrumb drill-down.
3. **Explorer & Architecture**: Filterable file explorer alongside detected Frontend Navigation Screens, Backend Express API Routes, Most-Imported Modules, and Unresolved Imports.
4. **Detail Inspector**: Synchronized panel showing imports, reverse dependencies (`importedBy`), exports, external packages, and file/folder stats.
