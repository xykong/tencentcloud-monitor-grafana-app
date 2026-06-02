# Grafana 13 CKafka MVP Release Notes

## Release

- Branch: `grafana-13-ckafka-mvp`
- Version: `2.9.5-grafana13-mvp`
- Package: `tencentcloud-monitor-app-2.9.5-grafana13-mvp.zip`
- SHA256: `8836fa67c4c2e33de7f3f0c2321e79ed81ed9b1dad2eb47acbc6bcba1e6bd399`
- Production Grafana: `13.0.1`
- Production datasource UID: `zhu-zhang-hao-tcm`
- Verified dashboard: `ZKSHN0M7z`, panel `51`

## Build and validation

Run from the repository root:

```bash
npm ci
go test ./...
npx jest --runTestsByPath \
  src/datasource/common/sign.test.ts \
  src/datasource/tc_monitor/_base/datasource.test.ts \
  src/datasource/tc_monitor/MonitorDatasource.test.ts \
  --runInBand
NODE_OPTIONS=--openssl-legacy-provider npm run build:ci
npm run build:backend
npm run validate:grafana13
```

Package the built `dist/` directory with the plugin directory name:

```bash
python3 - <<'PY'
from pathlib import Path
import zipfile

plugin_id = 'tencentcloud-monitor-app'
version = '2.9.5-grafana13-mvp'
zip_path = Path(f'{plugin_id}-{version}.zip')
if zip_path.exists():
    raise SystemExit(f'{zip_path} already exists')
with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zf:
    for path in Path('dist').rglob('*'):
        if path.is_file():
            zf.write(path, Path(plugin_id) / path.relative_to('dist'))
print(zip_path)
PY
shasum -a 256 tencentcloud-monitor-app-2.9.5-grafana13-mvp.zip
```

## Production verification evidence

The production deployment was verified with these checks:

- Grafana deployment: `generation=49 observed=49 updated=1 ready=1 available=1`
- Installed package SHA256: `8836fa67c4c2e33de7f3f0c2321e79ed81ed9b1dad2eb47acbc6bcba1e6bd399`
- Hardened backend evidence: backend binary contains `unsupported proxy host`
- Invalid host request: HTTP `400`, body contains `unsupported proxy host`
- Invalid action request: HTTP `400`, body contains `unsupported proxy action`
- Valid CKafka request: Tencent response `Msg=Success`, metric `InstanceProCount`, with `DataPoints`
- Browser panel check: title and legend present, no `No data`, no signing/proxy/Tencent API error

## Security constraints

`/proxy_v3` is intentionally narrow. Keep these constraints unless a future reviewed change expands the supported monitor API surface:

- Host: `monitor.tencentcloudapi.com`
- Service: `monitor`
- Version: `2018-07-24`
- Action: `GetMonitorData`
- Method: `POST`
- URI: `/`
- Query string: empty
- Headers: constructed server-side before signing

The plugin is currently unsigned for this MVP. Production deployment must pin the package SHA256 before unzipping, and any package change must update the infrastructure checksum and this release note together.
