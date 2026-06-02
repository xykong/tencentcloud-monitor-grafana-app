/**
 *
 * @param defaults 为对象
 * secretId
 * secretKey
 * action
 * region
 * host
 */

export default class SignV2 {
  defaults: any = {
    path: '/v2/index.php',
    method: 'POST',
  };
  backendSrv: any;
  datasourceId: number | string;
  datasourceUid?: string;
  constructor(defaults: any = {}) {
    this.defaults = Object.assign(this.defaults, defaults);
    this.defaults.secretKey = '';
    this.backendSrv = defaults.backendSrv;
    this.datasourceId = defaults.datasourceId;
    this.datasourceUid = defaults.datasourceUid;
  }

  generateQueryString = async () => {
    return this.getResourceQueryString();
  };

  async getResourceQueryString() {
    let res: { path?: string; querystring?: any; host?: string; intranet?: boolean } = {};
    const { data } = this.defaults;
    const payload = typeof data === 'string' ? data : JSON.stringify(data);
    const resourceId = this.datasourceUid || this.datasourceId;
    const resourcePath =
      this.datasourceUid || !Number.isInteger(Number(resourceId)) ? `uid/${resourceId}` : `${resourceId}`;
    const resp = await this.backendSrv.datasourceRequest({
      url: `/api/datasources/${resourcePath}/resources/sign_v2`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      data: {
        Host: this.defaults.host,
        Action: this.defaults.action,
        Version: this.defaults.version,
        Region: this.defaults.region,
        Method: this.defaults.method,
        Uri: this.defaults.path,
        Query: '',
        Body: payload,
      },
    });
    res = resp.data;
    const { path, querystring, host, intranet } = res;
    return { queryString: querystring, path: path, host: host, intranet: intranet };
  }
}
