import React, { PureComponent } from 'react';
import { AppPluginMeta, PluginConfigPageProps } from '@grafana/data';

// eslint-disable-next-line @typescript-eslint/no-empty-interface
interface GlobalSettings {}

type Props = PluginConfigPageProps<AppPluginMeta<GlobalSettings>>;

export class ConfigPage extends PureComponent<Props> {
  render() {
    const isEnabled = Boolean(this.props.plugin.meta?.enabled);

    return (
      <div>
        <h3>Tencent Cloud Monitor</h3>
        <p>
          This Grafana 13 MVP focuses on restoring saved Tencent Cloud Monitoring datasource queries, including CKafka
          dashboard panels. Configure Tencent Cloud access and enabled monitor services from the bundled Tencent Cloud
          Monitoring datasource settings.
        </p>
        <p>App status: {isEnabled ? 'enabled' : 'not enabled'}</p>
        <p>
          Legacy dashboard-folder import automation from the Angular app configuration page is intentionally not ported
          in this MVP; existing dashboards and manually imported dashboards continue to use the datasource runtime path.
        </p>
      </div>
    );
  }
}
