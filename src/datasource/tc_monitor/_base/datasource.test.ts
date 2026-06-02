import { BaseDatasource } from './datasource';

jest.mock('lodash', () => ({
  ...jest.requireActual('lodash'),
  __esModule: true,
  default: jest.requireActual('lodash'),
}));

jest.mock('moment', () => {
  const moment = jest.requireActual('moment');
  return {
    __esModule: true,
    default: moment,
    ...moment,
  };
});

jest.mock('../../common/constants', () => ({
  GetRequestParams: jest.fn((options) => Promise.resolve(options)),
  GetServiceAPIInfo: jest.fn(() => ({ path: '/monitor' })),
  ReplaceVariable: jest.fn((_, __, field) => field),
  GetDimensions: jest.fn(() => []),
  ParseQueryResult: jest.fn(() => []),
  SliceLength: jest.fn(() => []),
}));

jest.mock('../../common/datasourceStorage', () => ({
  __esModule: true,
  default: {},
}));

jest.mock('../../common/utils', () => ({
  getNamesapceFromService: jest.fn((service) => `QCE/${String(service).toUpperCase()}`),
  getTimeShiftInMs: jest.fn(() => 0),
}));

jest.mock('../../../locale', () => ({
  Language: { Chinese: 'zh-CN' },
  setLanguage: jest.fn(),
}));

class TestDatasource extends BaseDatasource {
  service = 'ckafka';
  InstanceAliasList = ['InstanceId'];
  templateQueryIdMap = { instance: 'InstanceId' };
}

describe('BaseDatasource', () => {
  it('uses UID proxy URL on Grafana 13 datasource instances', () => {
    const datasource = new TestDatasource(
      { uid: 'zhu-zhang-hao-tcm', id: 31, jsonData: { secretId: 'secret-id' } },
      {},
      { replace: (value: string) => value }
    );

    expect(datasource.url).toBe('/api/datasources/proxy/uid/zhu-zhang-hao-tcm');
  });

  it('throws Tencent API response errors instead of returning them as data', async () => {
    const datasource = new TestDatasource(
      { uid: 'zhu-zhang-hao-tcm', id: 31, jsonData: { secretId: 'secret-id' } },
      {
        datasourceRequest: jest.fn().mockResolvedValue({
          data: {
            Response: {
              Error: {
                Code: 'InvalidParameter',
                Message: 'Url key and value should be split by `=`.',
              },
              RequestId: 'request-id',
            },
          },
        }),
      },
      { replace: (value: string) => value }
    );

    await expect(
      datasource.doRequest({ url: '/monitor', data: {} }, 'monitor', { action: 'GetMonitorData' })
    ).rejects.toThrow(
      'TencentCloud monitor.GetMonitorData failed: InvalidParameter: Url key and value should be split by `=`. RequestId=request-id'
    );
  });

  it('passes target datasource UID to the signer when instance settings only contain numeric id', async () => {
    const datasourceRequest = jest.fn().mockResolvedValue({
      data: {
        Response: {
          DataPoints: [],
          RequestId: 'request-id',
        },
      },
    });
    const { GetRequestParams } = jest.requireMock('../../common/constants');
    GetRequestParams.mockClear();
    const datasource = new TestDatasource(
      { id: 31, jsonData: { secretId: 'secret-id' } },
      { datasourceRequest },
      { replace: (value: string) => value }
    );

    await datasource.doRequest({ url: '/monitor', data: {} }, 'monitor', {
      action: 'GetMonitorData',
      datasourceUid: 'zhu-zhang-hao-tcm',
    });

    expect(GetRequestParams).toHaveBeenCalledWith(
      expect.anything(),
      'monitor',
      expect.objectContaining({ action: 'GetMonitorData', datasourceUid: 'zhu-zhang-hao-tcm' }),
      'secret-id',
      'zhu-zhang-hao-tcm',
      expect.anything()
    );
  });

  it('derives the signer datasource UID from Grafana proxy URL when runtime settings omit uid', async () => {
    const datasourceRequest = jest.fn().mockResolvedValue({
      data: {
        Response: {
          DataPoints: [],
          RequestId: 'request-id',
        },
      },
    });
    const { GetRequestParams } = jest.requireMock('../../common/constants');
    GetRequestParams.mockClear();
    const datasource = new TestDatasource(
      {
        id: 31,
        url: '/api/datasources/proxy/uid/zhu-zhang-hao-tcm',
        jsonData: { secretId: 'secret-id' },
      },
      { datasourceRequest },
      { replace: (value: string) => value }
    );

    await datasource.doRequest({ url: '/monitor', data: {} }, 'monitor', { action: 'GetMonitorData' });

    expect(GetRequestParams).toHaveBeenCalledWith(
      expect.anything(),
      'monitor',
      expect.objectContaining({ action: 'GetMonitorData' }),
      'secret-id',
      'zhu-zhang-hao-tcm',
      expect.anything()
    );
  });

  it('derives the signer datasource UID from the resolved datasource proxy URL', async () => {
    const datasourceRequest = jest.fn().mockResolvedValue({
      data: {
        Response: {
          DataPoints: [],
          RequestId: 'request-id',
        },
      },
    });
    const { GetRequestParams } = jest.requireMock('../../common/constants');
    GetRequestParams.mockClear();
    const datasource = new TestDatasource(
      { id: 31, jsonData: { secretId: 'secret-id' } },
      { datasourceRequest },
      { replace: (value: string) => value }
    );
    datasource.url = '/api/datasources/proxy/uid/zhu-zhang-hao-tcm';

    await datasource.doRequest({ url: '/monitor', data: {} }, 'monitor', { action: 'GetMonitorData' });

    expect(GetRequestParams).toHaveBeenCalledWith(
      expect.anything(),
      'monitor',
      expect.objectContaining({ action: 'GetMonitorData' }),
      'secret-id',
      'zhu-zhang-hao-tcm',
      expect.anything()
    );
  });
});
