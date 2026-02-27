/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import { HttpStart } from '../../../../core/public';
import { API_BASE } from '../../common/constants';
import {
  GlueCatalog,
  GlueDatabase,
  GlueTable,
  TableSchema,
  JobEstimate,
  RehydrationJobRequest,
  RehydrationJobResponse,
  RecentJob,
  JobStatusResponse,
} from '../../common/types';

export class LogRehydrationApi {
  constructor(private readonly http: HttpStart) {}

  async listCatalogs(): Promise<GlueCatalog[]> {
    const res = await this.http.get<{ catalogs: GlueCatalog[] }>(`${API_BASE}/catalogs`);
    return res.catalogs;
  }

  async listDatabases(catalogId: string): Promise<GlueDatabase[]> {
    const res = await this.http.get<{ databases: GlueDatabase[] }>(`${API_BASE}/databases`, {
      query: { catalogId },
    });
    return res.databases;
  }

  async listTables(databaseName: string): Promise<GlueTable[]> {
    const res = await this.http.get<{ tables: GlueTable[] }>(`${API_BASE}/tables`, {
      query: { databaseName },
    });
    return res.tables;
  }

  async getTableSchema(tableName: string): Promise<TableSchema> {
    const res = await this.http.get<{ schema: TableSchema }>(`${API_BASE}/schema`, {
      query: { tableName },
    });
    return res.schema;
  }

  async getEstimate(params: {
    timeRangePreset: string;
    startTime?: string;
    endTime?: string;
    selectedColumns: string[];
    filters: any[];
  }): Promise<JobEstimate> {
    const res = await this.http.post<{ estimate: JobEstimate }>(`${API_BASE}/estimate`, {
      body: JSON.stringify(params),
    });
    return res.estimate;
  }

  async submitJob(request: RehydrationJobRequest): Promise<RehydrationJobResponse> {
    return this.http.post<RehydrationJobResponse>(`${API_BASE}/jobs`, {
      body: JSON.stringify(request),
    });
  }

  async listJobs(): Promise<RecentJob[]> {
    const res = await this.http.get<{ jobs: RecentJob[] }>(`${API_BASE}/jobs`);
    return res.jobs;
  }

  async getJobStatus(jobId: string): Promise<JobStatusResponse> {
    return this.http.get<JobStatusResponse>(`${API_BASE}/jobs/${jobId}`);
  }

  async cancelJob(jobId: string): Promise<void> {
    await this.http.delete(`${API_BASE}/jobs/${jobId}`);
  }
}
