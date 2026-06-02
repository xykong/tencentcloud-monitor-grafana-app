#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const sourceRoot = path.join(root, 'src');

const forbiddenPatterns = [
  {
    pattern: /setComponentsFromLegacyExports/,
    message: 'legacy app or datasource component registration',
  },
  {
    pattern: /getAngularLoader/,
    message: 'Grafana Angular loader usage',
  },
  {
    pattern: /grafana\/app\/core\/core_module/,
    message: 'Grafana Angular core module import',
  },
  {
    pattern: /grafana\/app\/plugins\/sdk/,
    message: 'legacy Grafana plugin SDK import',
  },
  {
    pattern: /from ['"]angular['"]/,
    message: 'Angular package import',
  },
  {
    pattern: /\brequire\(['"]angular['"]\)/,
    message: 'Angular package require',
  },
];

function walk(directory) {
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return walk(entryPath);
    }
    return entryPath;
  });
}

function isSourceFile(filePath) {
  return /\.(ts|tsx|js|jsx)$/.test(filePath);
}

function lineNumberForIndex(content, index) {
  return content.slice(0, index).split('\n').length;
}

const failures = [];

for (const filePath of walk(sourceRoot).filter(isSourceFile)) {
  const relativePath = path.relative(root, filePath);
  const content = fs.readFileSync(filePath, 'utf8');
  for (const { pattern, message } of forbiddenPatterns) {
    const match = content.match(pattern);
    if (match) {
      failures.push({
        path: relativePath,
        line: lineNumberForIndex(content, match.index || 0),
        message,
      });
    }
  }
}

if (failures.length > 0) {
  console.error('Grafana 13 compatibility check failed. Remove these Angular/legacy plugin APIs:');
  for (const failure of failures) {
    console.error(`- ${failure.path}:${failure.line} ${failure.message}`);
  }
  process.exit(1);
}

console.log('Grafana 13 compatibility check passed: no Angular or legacy plugin APIs found.');
