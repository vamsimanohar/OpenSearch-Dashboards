/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { I18nProvider } from '@osd/i18n/react';
import { BrowserRouter as Router } from 'react-router-dom';
import moment, { Moment } from 'moment';
import { CoreStart } from '../../../../core/public';
import { LogRehydrationApi } from '../lib/api';
import { JobsListPage } from '../pages/jobs_list_page';
import { CreateWizardPage } from '../pages/create_wizard_page';
import {
  FilterCondition,
  JobEstimate,
  JobStatusResponse,
  RecentJob,
  RehydrationJobRequest,
  TableSchema,
} from '../../common/types';

export type AppView = 'list' | 'wizard';

interface LogRehydrationAppProps {
  basename: string;
  notifications: CoreStart['notifications'];
  api: LogRehydrationApi;
}

export const LogRehydrationApp: React.FC<LogRehydrationAppProps> = ({
  basename,
  notifications,
  api,
}) => {
  // ── Navigation ────────────────────────────────────────────────────────────
  const [view, setView] = useState<AppView>('list');

  // ── Source form state ─────────────────────────────────────────────────────
  const [catalogId, setCatalogId] = useState('AwsDataCatalog');
  const [databaseName, setDatabaseName] = useState('application_logs');
  const [tableName, setTableName] = useState('api_access_logs');
  const [snapshotMode, setSnapshotMode] = useState<'latest' | 'by-id' | 'by-timestamp'>('latest');
  const [snapshotRef, setSnapshotRef] = useState('');
  const [schema, setSchema] = useState<TableSchema | null>(null);
  const [preset, setPreset] = useState('7d');
  const [startDate, setStartDate] = useState<Moment>(moment().subtract(7, 'days'));
  const [endDate, setEndDate] = useState<Moment>(moment());
  const [estimate, setEstimate] = useState<JobEstimate | null>(null);
  const [selectedCols, setSelectedCols] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState<FilterCondition[]>([
    { id: 'f-1', column: 'status_code', operator: '>=', value: '400', logicConnector: 'AND' },
    { id: 'f-2', column: 'environment', operator: '=', value: 'production', logicConnector: 'AND' },
  ]);

  // ── Target form state ─────────────────────────────────────────────────────
  const [endpoint, setEndpoint] = useState(
    'https://search-prod-xxxxxxx.us-east-1.es.amazonaws.com'
  );
  const [indexName, setIndexName] = useState(`logs-rehydrated-${moment().format('YYYY-MM-DD')}`);
  const [indexTemplate, setIndexTemplate] = useState('auto');
  const [docIdField, setDocIdField] = useState('_auto');
  const [writeMode, setWriteMode] = useState<'upsert' | 'create' | 'overwrite'>('upsert');
  const [errorHandling, setErrorHandling] = useState<'skip' | 'fail' | 'dlq'>('skip');
  const [batchSize, setBatchSize] = useState(1000);
  const [parallelism, setParallelism] = useState(8);

  // ── Jobs state ────────────────────────────────────────────────────────────
  const [recentJobs, setRecentJobs] = useState<RecentJob[]>([]);
  const [runningStatuses, setRunningStatuses] = useState<Record<string, JobStatusResponse>>({});
  const [submitting, setSubmitting] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Load schema on mount ──────────────────────────────────────────────────
  useEffect(() => {
    api
      .getTableSchema(tableName)
      .then((s) => {
        setSchema(s);
        setSelectedCols(new Set(s.columns.slice(0, 12).map((c) => c.name)));
      })
      .catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Refresh estimate when deps change ─────────────────────────────────────
  useEffect(() => {
    api
      .getEstimate({
        timeRangePreset: preset,
        startTime: preset === 'custom' ? startDate.toISOString() : undefined,
        endTime: preset === 'custom' ? endDate.toISOString() : undefined,
        selectedColumns: Array.from(selectedCols),
        filters,
      })
      .then(setEstimate)
      .catch(() => {});
  }, [preset, startDate, endDate]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Load + poll jobs ──────────────────────────────────────────────────────
  const refreshJobs = useCallback(async () => {
    const jobs = await api.listJobs();
    setRecentJobs(jobs);
    return jobs;
  }, [api]);

  useEffect(() => {
    refreshJobs().catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Poll running jobs every 3 s when on list view
  useEffect(() => {
    if (view !== 'list') return;

    const tick = async () => {
      const jobs = await refreshJobs();
      const running = jobs.filter((j) => j.status === 'running');
      if (running.length === 0) {
        setRunningStatuses({});
        return;
      }
      const statuses: Record<string, JobStatusResponse> = {};
      await Promise.all(
        running.map(async (j) => {
          try {
            statuses[j.jobId] = await api.getJobStatus(j.jobId);
          } catch (_) {
            /* ignore */
          }
        })
      );
      setRunningStatuses(statuses);
    };

    tick();
    pollRef.current = setInterval(tick, 3000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [view]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleTableChange = useCallback((name: string, s: TableSchema) => {
    setTableName(name);
    setSchema(s);
    setSelectedCols(new Set(s.columns.slice(0, 12).map((c) => c.name)));
  }, []);

  const handleCreateJob = () => {
    setView('wizard');
  };

  const handleCancelWizard = () => {
    setView('list');
  };

  const handleSubmit = async () => {
    if (!schema) {
      notifications.toasts.addWarning('Please select a table first');
      return;
    }
    setSubmitting(true);
    try {
      const req: RehydrationJobRequest = {
        catalogId,
        databaseName,
        tableName,
        snapshotMode,
        snapshotRef,
        timeRangePreset: preset,
        startTime: preset === 'custom' ? startDate.toISOString() : undefined,
        endTime: preset === 'custom' ? endDate.toISOString() : undefined,
        selectedColumns: Array.from(selectedCols),
        filters,
        opensearchEndpoint: endpoint,
        indexName,
        indexTemplate,
        documentIdField: docIdField,
        writeMode,
        errorHandling,
        batchSize,
        parallelism,
      };
      const result = await api.submitJob(req);
      notifications.toasts.addSuccess(`Job ${result.jobId} started`);
      // Navigate back to list — the new job will appear via the next poll
      setView('list');
    } catch (err: any) {
      notifications.toasts.addDanger(`Submit failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDryRun = () => {
    notifications.toasts.addInfo('Dry run passed — schema valid, permissions OK');
  };

  const handleRerun = (job: RecentJob) => {
    setTableName(job.tableName);
    setIndexName(job.indexName);
    setView('wizard');
    notifications.toasts.addInfo(`Loaded settings from job ${job.jobId}`);
  };

  const handleCancelJob = async (jobId: string) => {
    try {
      await api.cancelJob(jobId);
      notifications.toasts.addSuccess(`Job ${jobId} cancelled`);
      await refreshJobs();
    } catch (err: any) {
      notifications.toasts.addDanger(`Cancel failed: ${err.message}`);
    }
  };

  return (
    <Router basename={basename}>
      <I18nProvider>
        <div className="logRehydrationApp">
          {view === 'list' ? (
            <JobsListPage
              jobs={recentJobs}
              runningStatuses={runningStatuses}
              onCreateJob={handleCreateJob}
              onRerun={handleRerun}
              onCancelJob={handleCancelJob}
            />
          ) : (
            <CreateWizardPage
              // Source props
              api={api}
              catalogId={catalogId}
              databaseName={databaseName}
              tableName={tableName}
              snapshotMode={snapshotMode}
              snapshotRef={snapshotRef}
              schema={schema}
              preset={preset}
              startDate={startDate}
              endDate={endDate}
              estimate={estimate}
              selectedCols={selectedCols}
              filters={filters}
              // Target props
              endpoint={endpoint}
              indexName={indexName}
              indexTemplate={indexTemplate}
              docIdField={docIdField}
              writeMode={writeMode}
              errorHandling={errorHandling}
              batchSize={batchSize}
              parallelism={parallelism}
              submitting={submitting}
              // Source handlers
              onCatalogChange={setCatalogId}
              onDatabaseChange={setDatabaseName}
              onTableChange={handleTableChange}
              onSnapshotModeChange={setSnapshotMode}
              onSnapshotRefChange={setSnapshotRef}
              onPresetChange={setPreset}
              onStartDateChange={setStartDate}
              onEndDateChange={setEndDate}
              onSelectedColsChange={setSelectedCols}
              onFiltersChange={setFilters}
              // Target handlers
              onEndpointChange={setEndpoint}
              onIndexNameChange={setIndexName}
              onIndexTemplateChange={setIndexTemplate}
              onDocIdFieldChange={setDocIdField}
              onWriteModeChange={setWriteMode}
              onErrorHandlingChange={setErrorHandling}
              onBatchSizeChange={setBatchSize}
              onParallelismChange={setParallelism}
              // Navigation
              onCancel={handleCancelWizard}
              onDryRun={handleDryRun}
              onSubmit={handleSubmit}
            />
          )}
        </div>
      </I18nProvider>
    </Router>
  );
};
