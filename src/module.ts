import { AppPlugin } from '@grafana/data';
import { ConfigPage } from './components/ConfigPage';

export const plugin = new AppPlugin().addConfigPage({
  title: 'Config',
  id: 'config',
  body: ConfigPage,
});
