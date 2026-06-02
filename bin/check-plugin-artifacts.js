#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const distRoot = path.join(root, 'dist');

const requiredFiles = [
  'module.js',
  'plugin.json',
  'datasource/module.js',
  'datasource/plugin.json',
  'datasource/tencentcloud-monitor-app-backend_darwin_amd64',
  'datasource/tencentcloud-monitor-app-backend_darwin_arm64',
  'datasource/tencentcloud-monitor-app-backend_linux_amd64',
  'datasource/tencentcloud-monitor-app-backend_linux_arm',
  'datasource/tencentcloud-monitor-app-backend_linux_arm64',
  'datasource/tencentcloud-monitor-app-backend_windows_amd64.exe',
];

const forbiddenPaths = [
  'components/config.html',
  'components/config.js',
  'components/config.js.map',
  'datasource/config-editor/config.html',
  'datasource/query-ctrl/partials/query.editor.html',
];

const forbiddenContentPatterns = [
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
  {
    pattern: /QueryCtrl/,
    message: 'legacy Angular query controller reference',
  },
  {
    pattern: /query-ctrl/,
    message: 'legacy Angular query editor asset path',
  },
  {
    pattern: /query\.editor\.html/,
    message: 'legacy Angular query editor HTML asset',
  },
  {
    pattern: /config\.html/,
    message: 'legacy Angular config HTML asset',
  },
];

function readJSON(relativePath) {
  const fullPath = path.join(distRoot, relativePath);
  return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
}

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

function isTextArtifact(filePath) {
  return /\.(html|js|json|map)$/.test(filePath);
}

function lineNumberForIndex(content, index) {
  return content.slice(0, index).split('\n').length;
}

function assertFileExists(relativePath, failures) {
  const fullPath = path.join(distRoot, relativePath);
  if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
    failures.push(`missing required artifact: dist/${relativePath}`);
    return;
  }

  const size = fs.statSync(fullPath).size;
  if (size === 0) {
    failures.push(`empty required artifact: dist/${relativePath}`);
  }
}

function assertUnixExecutable(relativePath, failures) {
  const fullPath = path.join(distRoot, relativePath);
  if (!fs.existsSync(fullPath)) {
    return;
  }

  const mode = fs.statSync(fullPath).mode;
  if ((mode & 0o111) === 0) {
    failures.push(`backend artifact is not executable: dist/${relativePath}`);
  }
}

const failures = [];

if (!fs.existsSync(distRoot) || !fs.statSync(distRoot).isDirectory()) {
  failures.push('missing dist/ directory; run the frontend and backend build first');
} else {
  for (const relativePath of requiredFiles) {
    assertFileExists(relativePath, failures);
  }

  for (const relativePath of requiredFiles.filter((file) => !file.endsWith('.exe') && file.includes('-backend_'))) {
    assertUnixExecutable(relativePath, failures);
  }

  for (const relativePath of forbiddenPaths) {
    if (fs.existsSync(path.join(distRoot, relativePath))) {
      failures.push(`legacy artifact must not be packaged: dist/${relativePath}`);
    }
  }

  try {
    const appPlugin = readJSON('plugin.json');
    if (appPlugin.id !== 'tencentcloud-monitor-app') {
      failures.push(`unexpected app plugin id: ${appPlugin.id}`);
    }
    if (appPlugin.executable !== 'datasource/tencentcloud-monitor-app-backend') {
      failures.push(`unexpected app backend executable: ${appPlugin.executable}`);
    }

    const datasourceInclude = (appPlugin.includes || []).find((include) => include.type === 'datasource');
    if (!datasourceInclude) {
      failures.push('app plugin.json is missing a datasource include');
    } else if (datasourceInclude.path !== 'datasource/plugin.json') {
      failures.push(`datasource include must point at datasource/plugin.json, got: ${datasourceInclude.path}`);
    }
  } catch (error) {
    failures.push(`failed to parse dist/plugin.json: ${error.message}`);
  }

  try {
    const datasourcePlugin = readJSON('datasource/plugin.json');
    if (datasourcePlugin.id !== 'tencentcloud-monitor-datasource') {
      failures.push(`unexpected datasource plugin id: ${datasourcePlugin.id}`);
    }
    if (datasourcePlugin.executable !== 'tencentcloud-monitor-app-backend') {
      failures.push(`unexpected datasource backend executable: ${datasourcePlugin.executable}`);
    }
    if (datasourcePlugin.type !== 'datasource') {
      failures.push(`unexpected datasource plugin type: ${datasourcePlugin.type}`);
    }
  } catch (error) {
    failures.push(`failed to parse dist/datasource/plugin.json: ${error.message}`);
  }

  for (const filePath of walk(distRoot).filter(isTextArtifact)) {
    const content = fs.readFileSync(filePath, 'utf8');
    const relativePath = path.relative(root, filePath);
    for (const { pattern, message } of forbiddenContentPatterns) {
      const match = content.match(pattern);
      if (match) {
        failures.push(`${relativePath}:${lineNumberForIndex(content, match.index || 0)} ${message}`);
      }
    }
  }
}

if (failures.length > 0) {
  console.error('Plugin artifact check failed:');
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log('Plugin artifact check passed: dist contains backend binaries and no legacy Angular assets.');
