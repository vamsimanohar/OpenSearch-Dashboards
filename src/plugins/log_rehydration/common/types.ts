/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import { JobStatus } from './constants';

// ── Glue Catalog ────────────────────────────────────────────────────────────

export interface GlueCatalog {
  id: string;
  name: string;
}

export interface GlueDatabase {
  name: string;
  catalogId: string;
  description?: string;
  locationUri?: string;
}

export interface GlueTable {
  name: string;
  databaseName: string;
  storageLocation: string;
  format: string;
  rowCount: number;
  sizeBytes: number;
}

export interface ColumnSchema {
  name: string;
  type: 'string' | 'long' | 'integer' | 'double' | 'boolean' | 'timestamp' | 'date';
  isPartition: boolean;
  description?: string;
}

export interface TableSchema {
  tableName: string;
  databaseName: string;
  columns: ColumnSchema[];
  snapshotId: string;
  snapshotTimestamp: string;
  icebergVersion: number;
}

// ── Job Estimate ─────────────────────────────────────────────────────────────

export interface JobEstimateRequest {
  catalogId: string;
  databaseName: string;
  tableName: string;
  timeRangePreset?: string;
  startTime?: string;
  endTime?: string;
  selectedColumns: string[];
  filters: FilterCondition[];
}

export interface JobEstimate {
  estimatedRowCount: number;
  estimatedSizeBytes: number;
  estimatedFileCount: number;
  estimatedDurationSeconds: number;
  estimatedCostUsd: number;
}

// ── Filters ──────────────────────────────────────────────────────────────────

export type FilterOperator =
  | '='
  | '!='
  | '>'
  | '>='
  | '<'
  | '<='
  | 'LIKE'
  | 'IN'
  | 'IS NULL'
  | 'IS NOT NULL';

export interface FilterCondition {
  id: string;
  column: string;
  operator: FilterOperator;
  value: string;
  logicConnector: 'AND' | 'OR';
}

// ── Job Submit ────────────────────────────────────────────────────────────────

export interface RehydrationJobRequest {
  // Source
  catalogId: string;
  databaseName: string;
  tableName: string;
  snapshotMode: 'latest' | 'by-id' | 'by-timestamp';
  snapshotRef?: string;
  // Time range
  timeRangePreset: string;
  startTime?: string;
  endTime?: string;
  // Columns & filters
  selectedColumns: string[];
  filters: FilterCondition[];
  // Target
  opensearchEndpoint: string;
  indexName: string;
  indexTemplate?: string;
  documentIdField: string;
  writeMode: 'upsert' | 'create' | 'overwrite';
  errorHandling: 'skip' | 'fail' | 'dlq';
  batchSize: number;
  parallelism: number;
}

export interface RehydrationJobResponse {
  jobId: string;
  status: JobStatus;
  message: string;
  submittedAt: string;
}

// ── Job Status ────────────────────────────────────────────────────────────────

export interface JobPhase {
  name: string;
  status: 'pending' | 'running' | 'done' | 'failed';
  startedAt?: string;
  completedAt?: string;
}

export interface JobStatusResponse {
  jobId: string;
  status: JobStatus;
  progressPct: number;
  currentPhase: string;
  phases: JobPhase[];
  logLines: Array<{ timestamp: string; level: 'INFO' | 'WARN' | 'OK' | 'ERROR'; message: string }>;
  indexedDocs?: number;
  errorCount?: number;
  startedAt: string;
  completedAt?: string;
}

// ── Recent Jobs ───────────────────────────────────────────────────────────────

export interface RecentJob {
  jobId: string;
  tableName: string;
  timeRange: string;
  estimatedRows: string;
  indexName: string;
  duration?: string;
  status: JobStatus;
  submittedAt: string;
  submittedBy: string;
}
