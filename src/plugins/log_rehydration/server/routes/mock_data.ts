/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import { GlueCatalog, GlueDatabase, GlueTable, TableSchema, RecentJob } from '../../common/types';

export const MOCK_CATALOGS: GlueCatalog[] = [
  { id: 'AwsDataCatalog', name: 'AwsDataCatalog' },
  { id: 'analytics-catalog', name: 'analytics-catalog' },
  { id: 'prod-catalog', name: 'prod-catalog' },
];

export const MOCK_DATABASES: Record<string, GlueDatabase[]> = {
  AwsDataCatalog: [
    {
      name: 'application_logs',
      catalogId: 'AwsDataCatalog',
      description: 'Application log data',
      locationUri: 's3://prod-datalake/application_logs/',
    },
    {
      name: 'security_events',
      catalogId: 'AwsDataCatalog',
      description: 'Security and access events',
      locationUri: 's3://prod-datalake/security_events/',
    },
    {
      name: 'infra_metrics',
      catalogId: 'AwsDataCatalog',
      description: 'Infrastructure metrics',
      locationUri: 's3://prod-datalake/infra_metrics/',
    },
    {
      name: 'audit_trail',
      catalogId: 'AwsDataCatalog',
      description: 'User and admin audit logs',
      locationUri: 's3://prod-datalake/audit_trail/',
    },
  ],
  'analytics-catalog': [
    { name: 'clickstream', catalogId: 'analytics-catalog', description: 'User clickstream data' },
    {
      name: 'bi_reports',
      catalogId: 'analytics-catalog',
      description: 'Business intelligence reports',
    },
  ],
  'prod-catalog': [
    { name: 'transactions', catalogId: 'prod-catalog', description: 'Financial transactions' },
    { name: 'orders', catalogId: 'prod-catalog', description: 'Order data' },
  ],
};

export const MOCK_TABLES: Record<string, GlueTable[]> = {
  application_logs: [
    {
      name: 'api_access_logs',
      databaseName: 'application_logs',
      storageLocation: 's3://prod-datalake/application_logs/api_access_logs/',
      format: 'Parquet/Iceberg',
      rowCount: 4821033,
      sizeBytes: 319815065600,
    },
    {
      name: 'error_logs',
      databaseName: 'application_logs',
      storageLocation: 's3://prod-datalake/application_logs/error_logs/',
      format: 'Parquet/Iceberg',
      rowCount: 512000,
      sizeBytes: 2147483648,
    },
    {
      name: 'auth_events',
      databaseName: 'application_logs',
      storageLocation: 's3://prod-datalake/application_logs/auth_events/',
      format: 'Parquet/Iceberg',
      rowCount: 1204000,
      sizeBytes: 5368709120,
    },
  ],
  security_events: [
    {
      name: 'firewall_logs',
      databaseName: 'security_events',
      storageLocation: 's3://prod-datalake/security_events/firewall_logs/',
      format: 'Parquet/Iceberg',
      rowCount: 9872000,
      sizeBytes: 42949672960,
    },
    {
      name: 'ids_alerts',
      databaseName: 'security_events',
      storageLocation: 's3://prod-datalake/security_events/ids_alerts/',
      format: 'Parquet/Iceberg',
      rowCount: 230000,
      sizeBytes: 1073741824,
    },
  ],
  infra_metrics: [
    {
      name: 'cpu_metrics',
      databaseName: 'infra_metrics',
      storageLocation: 's3://prod-datalake/infra_metrics/cpu_metrics/',
      format: 'Parquet/Iceberg',
      rowCount: 28400000,
      sizeBytes: 107374182400,
    },
    {
      name: 'network_io',
      databaseName: 'infra_metrics',
      storageLocation: 's3://prod-datalake/infra_metrics/network_io/',
      format: 'Parquet/Iceberg',
      rowCount: 12100000,
      sizeBytes: 53687091200,
    },
  ],
  audit_trail: [
    {
      name: 'user_actions',
      databaseName: 'audit_trail',
      storageLocation: 's3://prod-datalake/audit_trail/user_actions/',
      format: 'Parquet/Iceberg',
      rowCount: 3200000,
      sizeBytes: 10737418240,
    },
    {
      name: 'admin_changes',
      databaseName: 'audit_trail',
      storageLocation: 's3://prod-datalake/audit_trail/admin_changes/',
      format: 'Parquet/Iceberg',
      rowCount: 41000,
      sizeBytes: 104857600,
    },
  ],
};

export const MOCK_SCHEMAS: Record<string, TableSchema> = {
  api_access_logs: {
    tableName: 'api_access_logs',
    databaseName: 'application_logs',
    snapshotId: 'snap-7f3a9c2e1b8d4a56',
    snapshotTimestamp: '2026-02-26T21:00:00Z',
    icebergVersion: 2,
    columns: [
      {
        name: 'timestamp',
        type: 'timestamp',
        isPartition: true,
        description: 'Event timestamp (partition key)',
      },
      {
        name: 'service_name',
        type: 'string',
        isPartition: true,
        description: 'Originating service name',
      },
      {
        name: 'environment',
        type: 'string',
        isPartition: true,
        description: 'Deployment environment (partition key)',
      },
      {
        name: 'request_id',
        type: 'string',
        isPartition: false,
        description: 'Unique request identifier',
      },
      { name: 'trace_id', type: 'string', isPartition: false, description: 'Distributed trace ID' },
      { name: 'method', type: 'string', isPartition: false, description: 'HTTP method' },
      { name: 'path', type: 'string', isPartition: false, description: 'Request URI path' },
      {
        name: 'status_code',
        type: 'integer',
        isPartition: false,
        description: 'HTTP response status code',
      },
      {
        name: 'latency_ms',
        type: 'long',
        isPartition: false,
        description: 'Response latency in milliseconds',
      },
      { name: 'user_id', type: 'string', isPartition: false, description: 'Authenticated user ID' },
      { name: 'ip_address', type: 'string', isPartition: false, description: 'Client IP address' },
      {
        name: 'user_agent',
        type: 'string',
        isPartition: false,
        description: 'HTTP User-Agent header',
      },
      {
        name: 'response_size',
        type: 'long',
        isPartition: false,
        description: 'Response body size in bytes',
      },
      { name: 'bytes_sent', type: 'long', isPartition: false, description: 'Total bytes sent' },
      {
        name: 'ssl_protocol',
        type: 'string',
        isPartition: false,
        description: 'TLS/SSL protocol version',
      },
      { name: 'referer', type: 'string', isPartition: false, description: 'HTTP Referer header' },
      {
        name: 'error_msg',
        type: 'string',
        isPartition: false,
        description: 'Error message if applicable',
      },
      { name: 'is_bot', type: 'boolean', isPartition: false, description: 'Bot traffic flag' },
    ],
  },
  error_logs: {
    tableName: 'error_logs',
    databaseName: 'application_logs',
    snapshotId: 'snap-3a1c8d7e2f9b5c40',
    snapshotTimestamp: '2026-02-26T20:30:00Z',
    icebergVersion: 2,
    columns: [
      { name: 'timestamp', type: 'timestamp', isPartition: true, description: 'Error timestamp' },
      {
        name: 'service_name',
        type: 'string',
        isPartition: true,
        description: 'Service that produced the error',
      },
      { name: 'environment', type: 'string', isPartition: true, description: 'Environment' },
      { name: 'error_id', type: 'string', isPartition: false, description: 'Unique error ID' },
      {
        name: 'level',
        type: 'string',
        isPartition: false,
        description: 'Log level (ERROR, FATAL)',
      },
      { name: 'message', type: 'string', isPartition: false, description: 'Error message' },
      { name: 'stack_trace', type: 'string', isPartition: false, description: 'Stack trace' },
      {
        name: 'request_id',
        type: 'string',
        isPartition: false,
        description: 'Associated request ID',
      },
      { name: 'user_id', type: 'string', isPartition: false, description: 'Affected user ID' },
    ],
  },
  auth_events: {
    tableName: 'auth_events',
    databaseName: 'application_logs',
    snapshotId: 'snap-9b2e4f1a7c3d8e50',
    snapshotTimestamp: '2026-02-26T21:15:00Z',
    icebergVersion: 2,
    columns: [
      { name: 'timestamp', type: 'timestamp', isPartition: true, description: 'Event timestamp' },
      { name: 'environment', type: 'string', isPartition: true, description: 'Environment' },
      {
        name: 'event_type',
        type: 'string',
        isPartition: false,
        description: 'LOGIN_SUCCESS, LOGIN_FAILURE, LOGOUT, TOKEN_REFRESH',
      },
      { name: 'user_id', type: 'string', isPartition: false, description: 'User ID' },
      { name: 'username', type: 'string', isPartition: false, description: 'Username' },
      { name: 'ip_address', type: 'string', isPartition: false, description: 'Client IP' },
      { name: 'user_agent', type: 'string', isPartition: false, description: 'Client user agent' },
      {
        name: 'mfa_used',
        type: 'boolean',
        isPartition: false,
        description: 'Whether MFA was used',
      },
      { name: 'session_id', type: 'string', isPartition: false, description: 'Session identifier' },
      {
        name: 'failure_reason',
        type: 'string',
        isPartition: false,
        description: 'Reason for login failure',
      },
    ],
  },
  firewall_logs: {
    tableName: 'firewall_logs',
    databaseName: 'security_events',
    snapshotId: 'snap-c4d7e2f8a1b3c90e',
    snapshotTimestamp: '2026-02-26T21:30:00Z',
    icebergVersion: 2,
    columns: [
      { name: 'timestamp', type: 'timestamp', isPartition: true, description: 'Log timestamp' },
      { name: 'date', type: 'date', isPartition: true, description: 'Date partition' },
      { name: 'src_ip', type: 'string', isPartition: false, description: 'Source IP address' },
      { name: 'dst_ip', type: 'string', isPartition: false, description: 'Destination IP' },
      { name: 'src_port', type: 'integer', isPartition: false, description: 'Source port' },
      { name: 'dst_port', type: 'integer', isPartition: false, description: 'Destination port' },
      { name: 'protocol', type: 'string', isPartition: false, description: 'Network protocol' },
      { name: 'action', type: 'string', isPartition: false, description: 'ALLOW, DENY, DROP' },
      { name: 'bytes_in', type: 'long', isPartition: false, description: 'Inbound bytes' },
      { name: 'bytes_out', type: 'long', isPartition: false, description: 'Outbound bytes' },
      { name: 'rule_id', type: 'string', isPartition: false, description: 'Firewall rule ID' },
    ],
  },
};

const PRESET_ESTIMATES: Record<string, { rows: number; sizeBytes: number; files: number }> = {
  '1h': { rows: 1100000, sizeBytes: 4509715456, files: 38 },
  '6h': { rows: 6800000, sizeBytes: 27917287424, files: 230 },
  '24h': { rows: 27300000, sizeBytes: 111669149696, files: 920 },
  '7d': { rows: 84200000, sizeBytes: 335007449088, files: 2841 },
  '30d': { rows: 361000000, sizeBytes: 1440673873920, files: 12100 },
  custom: { rows: 0, sizeBytes: 0, files: 0 },
};

export const getMockEstimate = (preset: string) => {
  const base = PRESET_ESTIMATES[preset] || PRESET_ESTIMATES['7d'];
  return {
    estimatedRowCount: base.rows,
    estimatedSizeBytes: base.sizeBytes,
    estimatedFileCount: base.files,
    estimatedDurationSeconds: Math.ceil(base.rows / 80000),
    estimatedCostUsd: parseFloat(
      ((base.sizeBytes / (1024 * 1024 * 1024)) * 0.023 * 0.5).toFixed(2)
    ),
  };
};

export const MOCK_RECENT_JOBS: RecentJob[] = [
  {
    jobId: 'rhy-20260226-a3c1',
    tableName: 'api_access_logs',
    timeRange: 'Last 24h',
    estimatedRows: '27.3M',
    indexName: 'logs-rehydrated-2026-02-26',
    duration: '14m 32s',
    status: 'running',
    submittedAt: '2026-02-26T20:00:00Z',
    submittedBy: 'admin',
  },
  {
    jobId: 'rhy-20260225-f8b2',
    tableName: 'auth_events',
    timeRange: 'Last 7d',
    estimatedRows: '12.1M',
    indexName: 'auth-rehydrated-2026-02-25',
    duration: '9m 11s',
    status: 'success',
    submittedAt: '2026-02-25T14:30:00Z',
    submittedBy: 'admin',
  },
  {
    jobId: 'rhy-20260224-c5d3',
    tableName: 'error_logs',
    timeRange: 'Last 30d',
    estimatedRows: '2.4M',
    indexName: 'errors-rehydrated-2026-02-24',
    duration: '22m 04s',
    status: 'success',
    submittedAt: '2026-02-24T09:00:00Z',
    submittedBy: 'analyst',
  },
  {
    jobId: 'rhy-20260223-e9f4',
    tableName: 'api_access_logs',
    timeRange: 'Custom',
    estimatedRows: '—',
    indexName: 'logs-debug',
    duration: '0m 12s',
    status: 'failed',
    submittedAt: '2026-02-23T16:45:00Z',
    submittedBy: 'analyst',
  },
  {
    jobId: 'rhy-20260222-b1a5',
    tableName: 'firewall_logs',
    timeRange: 'Last 7d',
    estimatedRows: '81.9M',
    indexName: 'firewall-rehydrated-2026-02-22',
    duration: '31m 58s',
    status: 'success',
    submittedAt: '2026-02-22T11:00:00Z',
    submittedBy: 'admin',
  },
];
