/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

export const PLUGIN_ID = 'logRehydration';
export const PLUGIN_NAME = 'log_rehydration';
export const PLUGIN_NAME_AS_TITLE = 'Log Rehydration';
export const PLUGIN_DESCRIPTION =
  'Rehydrate historical logs from S3 Iceberg / Glue tables back into OpenSearch for ad-hoc analysis.';

// API route base
export const API_BASE = '/api/log_rehydration';

// Job statuses
export const JOB_STATUS = {
  PENDING: 'pending',
  RUNNING: 'running',
  SUCCESS: 'success',
  FAILED: 'failed',
} as const;

export type JobStatus = typeof JOB_STATUS[keyof typeof JOB_STATUS];
