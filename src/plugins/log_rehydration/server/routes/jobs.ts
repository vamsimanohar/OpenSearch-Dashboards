/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import { schema } from '@osd/config-schema';
import { IRouter } from '../../../../core/server';
import { API_BASE } from '../../common/constants';
import { MOCK_RECENT_JOBS } from './mock_data';
import { RecentJob, JobStatusResponse } from '../../common/types';

// In-memory job store (mock)
const jobStore: Map<string, RecentJob & { startedAt: number }> = new Map(
  MOCK_RECENT_JOBS.map((j) => [j.jobId, { ...j, startedAt: Date.now() - 900000 }])
);

export function registerJobRoutes(router: IRouter) {
  // POST /api/log_rehydration/jobs  — submit a new job
  router.post(
    {
      path: `${API_BASE}/jobs`,
      validate: {
        body: schema.object({
          catalogId: schema.string(),
          databaseName: schema.string(),
          tableName: schema.string(),
          snapshotMode: schema.string(),
          snapshotRef: schema.maybe(schema.string()),
          timeRangePreset: schema.string(),
          startTime: schema.maybe(schema.string()),
          endTime: schema.maybe(schema.string()),
          selectedColumns: schema.arrayOf(schema.string()),
          filters: schema.arrayOf(schema.any(), { defaultValue: [] }),
          opensearchEndpoint: schema.string(),
          indexName: schema.string(),
          indexTemplate: schema.maybe(schema.string()),
          documentIdField: schema.string(),
          writeMode: schema.string(),
          errorHandling: schema.string(),
          batchSize: schema.number(),
          parallelism: schema.number(),
        }),
      },
    },
    async (_ctx, req, res) => {
      await delay(600);
      const jobId = `rhy-${Date.now().toString(36).toUpperCase()}`;
      const now = new Date().toISOString();
      const newJob: RecentJob & { startedAt: number } = {
        jobId,
        tableName: req.body.tableName,
        timeRange:
          req.body.timeRangePreset === 'custom' ? 'Custom' : `Last ${req.body.timeRangePreset}`,
        estimatedRows: '~84.2M',
        indexName: req.body.indexName,
        status: 'running',
        submittedAt: now,
        submittedBy: 'admin',
        startedAt: Date.now(),
      };
      jobStore.set(jobId, newJob);
      return res.ok({
        body: {
          jobId,
          status: 'running',
          message: 'Rehydration job submitted successfully',
          submittedAt: now,
        },
      });
    }
  );

  // GET /api/log_rehydration/jobs  — list recent jobs
  router.get({ path: `${API_BASE}/jobs`, validate: false }, async (_ctx, _req, res) => {
    await delay(200);
    const jobs = Array.from(jobStore.values()).map(({ startedAt, ...j }) => j);
    return res.ok({ body: { jobs } });
  });

  // GET /api/log_rehydration/jobs/:jobId  — get job status & progress
  router.get(
    {
      path: `${API_BASE}/jobs/{jobId}`,
      validate: {
        params: schema.object({ jobId: schema.string() }),
      },
    },
    async (_ctx, req, res) => {
      await delay(150);
      const { jobId } = req.params;
      const job = jobStore.get(jobId);
      if (!job) {
        return res.notFound({ body: `Job ${jobId} not found` });
      }

      const elapsed = (Date.now() - job.startedAt) / 1000; // seconds
      const totalDuration = 1100; // ~18 min for mock
      const pct = Math.min(100, Math.round((elapsed / totalDuration) * 100));
      const isDone = pct >= 100;

      if (isDone && job.status === 'running') {
        job.status = 'success';
        job.duration = formatDuration(elapsed);
        jobStore.set(jobId, job);
      }

      const statusResponse: JobStatusResponse = {
        jobId,
        status: job.status,
        progressPct: pct,
        currentPhase: getPhaseForPct(pct),
        phases: [
          { name: 'Planning', status: pct >= 10 ? 'done' : pct > 0 ? 'running' : 'pending' },
          { name: 'Scanning', status: pct >= 40 ? 'done' : pct >= 10 ? 'running' : 'pending' },
          { name: 'Transform', status: pct >= 70 ? 'done' : pct >= 40 ? 'running' : 'pending' },
          { name: 'Indexing', status: isDone ? 'done' : pct >= 70 ? 'running' : 'pending' },
        ],
        logLines: getMockLogLines(pct),
        indexedDocs: isDone ? 84218441 : Math.round((pct / 100) * 84218441),
        errorCount: 0,
        startedAt: new Date(job.startedAt).toISOString(),
        completedAt: isDone ? new Date().toISOString() : undefined,
      };

      return res.ok({ body: statusResponse });
    }
  );

  // DELETE /api/log_rehydration/jobs/:jobId  — cancel a job
  router.delete(
    {
      path: `${API_BASE}/jobs/{jobId}`,
      validate: {
        params: schema.object({ jobId: schema.string() }),
      },
    },
    async (_ctx, req, res) => {
      await delay(300);
      const { jobId } = req.params;
      const job = jobStore.get(jobId);
      if (!job) {
        return res.notFound({ body: `Job ${jobId} not found` });
      }
      if (job.status !== 'running') {
        return res.badRequest({ body: `Job ${jobId} is not running` });
      }
      job.status = 'failed';
      job.duration = 'cancelled';
      jobStore.set(jobId, job);
      return res.ok({ body: { message: `Job ${jobId} cancelled` } });
    }
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}m ${s}s`;
}

function getPhaseForPct(pct: number): string {
  if (pct < 10) return 'Initializing job...';
  if (pct < 40) return 'Scanning Parquet files...';
  if (pct < 70) return 'Transforming and filtering rows...';
  if (pct < 100) return 'Indexing documents to OpenSearch...';
  return 'Completed';
}

function getMockLogLines(pct: number) {
  const ALL_LINES = [
    { at: 5, level: 'INFO' as const, message: 'Resolving Glue table metadata...' },
    { at: 8, level: 'INFO' as const, message: 'Snapshot snap-7f3a9c2e validated — Iceberg v2' },
    { at: 12, level: 'INFO' as const, message: 'Listing Iceberg manifest files...' },
    { at: 16, level: 'INFO' as const, message: 'Found 2,841 Parquet files (312 GB)' },
    {
      at: 22,
      level: 'INFO' as const,
      message: 'Applying partition pruning: environment=production',
    },
    { at: 28, level: 'OK' as const, message: 'After pruning: 1,204 files selected' },
    { at: 35, level: 'INFO' as const, message: 'Initializing 8 reader workers...' },
    { at: 40, level: 'OK' as const, message: 'Workers ready. Starting scan phase.' },
    { at: 50, level: 'INFO' as const, message: 'Scanned 602/1204 files (50%) — 42.1M rows' },
    { at: 60, level: 'INFO' as const, message: `Bulk indexing started` },
    { at: 70, level: 'INFO' as const, message: 'Scanned 843/1204 files (70%)' },
    { at: 80, level: 'WARN' as const, message: 'Slow shard on os-node-3, retrying batch...' },
    { at: 88, level: 'INFO' as const, message: 'Scanned 1081/1204 files (90%)' },
    { at: 94, level: 'INFO' as const, message: 'Flushing final batches...' },
    { at: 100, level: 'OK' as const, message: '✓ Job complete — 84,218,441 docs indexed.' },
  ];
  const now = Date.now();
  return ALL_LINES.filter((l) => pct >= l.at).map((l) => ({
    timestamp: new Date(now - (pct - l.at) * 1000).toISOString(),
    level: l.level,
    message: l.message,
  }));
}
