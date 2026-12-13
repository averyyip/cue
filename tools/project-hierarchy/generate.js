#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const http = require('http');
const { analyzeProject, formatAsciiTree } = require('./analyze');
const { renderHtml } = require('./renderHtml');

function parseArgs(argv) {
  const args = {
    root: process.cwd(),
    out: path.join(process.cwd(), 'tools', 'project-hierarchy', 'hierarchy.html'),
    json: null,
    ascii: false,
    serve: false,
    port: 4173,
    maxDepth: Infinity,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--help' || token === '-h') {
      args.help = true;
    } else if (token === '--root' && argv[i + 1]) {
      args.root = path.resolve(argv[i + 1]);
      i += 1;
    } else if ((token === '--out' || token === '-o') && argv[i + 1]) {
      args.out = path.resolve(argv[i + 1]);
      i += 1;
    } else if (token === '--json' && argv[i + 1]) {
      args.json = path.resolve(argv[i + 1]);
      i += 1;
    } else if (token === '--ascii' || token === '--tree') {
      args.ascii = true;
    } else if (token === '--depth' && argv[i + 1]) {
      args.maxDepth = Number(argv[i + 1]);
      i += 1;
    } else if (token === '--serve') {
      args.serve = true;
      if (argv[i + 1] && /^\d+$/.test(argv[i + 1])) {
        args.port = Number(argv[i + 1]);
        i += 1;
      }
    }
  }

  return args;
}

function printHelp() {
  console.log(`Project Hierarchy Visualizer

Usage:
  node tools/project-hierarchy/generate.js [options]

Options:
  --root <dir>     Project root to analyze (default: current working directory)
  --out, -o <file> Output HTML file path (default: tools/project-hierarchy/hierarchy.html)
  --json <file>    Also write raw analyzed JSON data to <file>
  --ascii          Print an ASCII hierarchy tree to stdout instead of writing HTML
  --depth <n>      Max depth for --ascii output
  --serve [port]   Generate HTML and serve it locally (default port: 4173)
  -h, --help       Show this help message
`);
}

function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (args.help) {
    printHelp();
    return null;
  }

  const excludePaths = [];
  const relOut = path.relative(args.root, args.out);
  if (relOut && !relOut.startsWith('..')) {
    excludePaths.push(relOut);
  }
  if (args.json) {
    const relJson = path.relative(args.root, args.json);
    if (relJson && !relJson.startsWith('..')) {
      excludePaths.push(relJson);
    }
  }

  const data = analyzeProject(args.root, { excludePaths });

  if (args.ascii) {
    console.log(formatAsciiTree(data.tree, { maxDepth: args.maxDepth }));
    return data;
  }

  const html = renderHtml(data);
  fs.mkdirSync(path.dirname(args.out), { recursive: true });
  fs.writeFileSync(args.out, html, 'utf8');
  console.log(
    `Generated project hierarchy visualizer: ${args.out} (${data.summary.totalFiles} files, ${data.summary.totalDirs} directories, ${data.summary.totalInternalEdges} internal links)`
  );

  if (args.json) {
    fs.mkdirSync(path.dirname(args.json), { recursive: true });
    fs.writeFileSync(args.json, JSON.stringify(data, null, 2), 'utf8');
    console.log(`Wrote JSON hierarchy data: ${args.json}`);
  }

  if (args.serve) {
    const server = http.createServer((req, res) => {
      if (req.url === '/data.json') {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(data, null, 2));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
    });

    server.listen(args.port, '127.0.0.1', () => {
      console.log(`Serving visualizer at http://127.0.0.1:${args.port}`);
      console.log('Press Ctrl+C to stop.');
    });
  }

  return data;
}

if (require.main === module) {
  run();
}

module.exports = {
  parseArgs,
  run,
};
