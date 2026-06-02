import Sign from './sign';

jest.mock('moment', () => {
  const moment = jest.requireActual('moment');
  return {
    __esModule: true,
    default: moment,
    ...moment,
  };
});

describe('Sign', () => {
  it('uses Grafana UID resource endpoint when datasource identifier is a UID', async () => {
    const datasourceRequest = jest.fn().mockResolvedValue({
      data: {
        authorization: 'signed',
        token: '',
        intranet: false,
      },
    });

    const sign = new Sign({
      secretId: 'secret-id',
      service: 'monitor',
      action: 'GetMonitorData',
      host: 'monitor.tencentcloudapi.com',
      version: '2018-07-24',
      payload: {},
      region: 'ap-guangzhou',
      backendSrv: { datasourceRequest },
      datasourceId: 'zhu-zhang-hao-tcm',
    });

    await sign.getHeader();

    expect(datasourceRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/datasources/uid/zhu-zhang-hao-tcm/resources/sign_v3',
      })
    );
  });

  it('keeps the numeric Grafana resource endpoint when only numeric id is available', async () => {
    const datasourceRequest = jest.fn().mockResolvedValue({
      data: {
        authorization: 'signed',
        token: '',
        intranet: false,
      },
    });

    const sign = new Sign({
      secretId: 'secret-id',
      service: 'monitor',
      action: 'GetMonitorData',
      host: 'monitor.tencentcloudapi.com',
      version: '2018-07-24',
      payload: {},
      region: 'ap-guangzhou',
      backendSrv: { datasourceRequest },
      datasourceId: 31,
    });

    await sign.getHeader();

    expect(datasourceRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/datasources/31/resources/sign_v3',
      })
    );
  });

  it('throws when Grafana resource signing fails', async () => {
    const datasourceRequest = jest.fn().mockRejectedValue(new Error('resource not found'));

    const sign = new Sign({
      secretId: 'secret-id',
      service: 'monitor',
      action: 'GetMonitorData',
      host: 'monitor.tencentcloudapi.com',
      version: '2018-07-24',
      payload: {},
      region: 'ap-guangzhou',
      backendSrv: { datasourceRequest },
      datasourceId: 'zhu-zhang-hao-tcm',
    });

    await expect(sign.getHeader()).rejects.toThrow('resource not found');
  });

  it('prefers explicit datasource UID over numeric datasource id', async () => {
    const datasourceRequest = jest.fn().mockResolvedValue({
      data: {
        authorization: 'signed',
        token: '',
        intranet: false,
      },
    });

    const sign = new Sign({
      secretId: 'secret-id',
      service: 'monitor',
      action: 'GetMonitorData',
      host: 'monitor.tencentcloudapi.com',
      version: '2018-07-24',
      payload: {},
      region: 'ap-guangzhou',
      backendSrv: { datasourceRequest },
      datasourceId: 31,
      datasourceUid: 'zhu-zhang-hao-tcm',
    });

    await sign.getHeader();

    expect(datasourceRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/datasources/uid/zhu-zhang-hao-tcm/resources/sign_v3',
      })
    );
  });

  it('builds a backend resource proxy request for Grafana 13', () => {
    const sign = new Sign({
      secretId: 'secret-id',
      service: 'monitor',
      action: 'GetMonitorData',
      host: 'monitor.tencentcloudapi.com',
      version: '2018-07-24',
      payload: { Namespace: 'QCE/CKAFKA' },
      region: 'ap-guangzhou',
      backendSrv: { datasourceRequest: jest.fn() },
      datasourceId: 31,
      datasourceUid: 'zhu-zhang-hao-tcm',
    });

    expect(sign.getResourceProxyRequest('zh-CN')).toEqual(
      expect.objectContaining({
        url: '/api/datasources/uid/zhu-zhang-hao-tcm/resources/proxy_v3',
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-tc-language': 'zh-CN' },
        data: expect.objectContaining({
          Host: 'monitor.tencentcloudapi.com',
          Service: 'monitor',
          Action: 'GetMonitorData',
          Body: '{"Namespace":"QCE/CKAFKA"}',
        }),
      })
    );
  });
});
