import React, { FC, useEffect } from 'react';
import { TCMonitorDatasource } from '../tc_monitor/MonitorDatasource';
import { QueryInfo, ServiceType } from '../types';

type MonitorQueryInfo = QueryInfo & {
  namespace?: string;
  service?: string;
  [key: string]: unknown;
};

interface Props {
  query: QueryInfo;
  onChange: (query: QueryInfo) => void;
  onRunQuery: () => void;
  datasource: TCMonitorDatasource;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringifyValue(value: unknown): string {
  if (value === undefined || value === null || value === '') {
    return '-';
  }

  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  return JSON.stringify(value);
}

export const MonitorQueryEditor: FC<Props> = ({ query, onChange, onRunQuery }) => {
  const monitorQuery = query as MonitorQueryInfo;
  const service = monitorQuery.service;
  const serviceQuery = service ? monitorQuery[service] : undefined;
  const serviceFields = isRecord(serviceQuery) ? serviceQuery : {};

  useEffect(() => {
    if (query.serviceType !== ServiceType.monitor) {
      onChange({ ...query, serviceType: ServiceType.monitor });
    }
  }, [onChange, query]);

  return (
    <div>
      <p>
        Grafana 13 CKafka MVP: saved Tencent Cloud Monitor dashboard queries continue to run through the existing
        datasource and Go backend path. Full React query-builder editing is not implemented in this MVP.
      </p>
      <dl>
        <dt>Namespace</dt>
        <dd>{stringifyValue(monitorQuery.namespace)}</dd>
        <dt>Service</dt>
        <dd>{stringifyValue(service)}</dd>
        <dt>Metric</dt>
        <dd>{stringifyValue(serviceFields.metricName)}</dd>
        <dt>Region</dt>
        <dd>{stringifyValue(serviceFields.region)}</dd>
        <dt>Period</dt>
        <dd>{stringifyValue(serviceFields.period)}</dd>
      </dl>
      {monitorQuery.namespace === 'QCE/CKAFKA' && (
        <p>CKafka saved query detected. The existing CKFKADatasource query path is preserved.</p>
      )}
      <button type="button" onClick={onRunQuery}>
        Run Query
      </button>
    </div>
  );
};
