import { LoadingState } from '@grafana/data';

jest.mock('lodash', () => ({
  ...jest.requireActual('lodash'),
  __esModule: true,
  default: jest.requireActual('lodash'),
}));

jest.mock('./index', () => ({
  Datasources: {},
  SERVICES: [{ service: 'ckafka', namespace: 'QCE/CKAFKA' }],
}));

jest.mock('../common/constants', () => ({
  GetServiceFromNamespace: (namespace: string) => (namespace === 'QCE/CKAFKA' ? 'ckafka' : ''),
  ParseMetricQuery: jest.fn(),
}));

import { TCMonitorDatasource } from './MonitorDatasource';

describe('TCMonitorDatasource', () => {
  it('routes saved CKafka dashboard targets by namespace when service is missing', async () => {
    const datasource = new TCMonitorDatasource({ jsonData: { ckafka: true } }, {}, {});
    const ckafkaQuery = jest.fn().mockResolvedValue([{ target: 'ckafka' }]);

    Object.defineProperty(datasource, 'CKAFKADatasource', {
      configurable: true,
      value: { query: ckafkaQuery },
    });

    const result = await datasource.query({
      targets: [
        {
          refId: 'A',
          namespace: 'QCE/CKAFKA',
          ckafka: {
            region: 'ap-guangzhou',
            metricName: 'InstanceProCount',
          },
        },
      ],
    });

    expect(ckafkaQuery).toHaveBeenCalledTimes(1);
    expect(ckafkaQuery.mock.calls[0][0].targets).toEqual([
      expect.objectContaining({ namespace: 'QCE/CKAFKA', service: 'ckafka' }),
    ]);
    expect(result).toEqual({ data: [{ target: 'ckafka' }], state: LoadingState.Done });
  });
});
