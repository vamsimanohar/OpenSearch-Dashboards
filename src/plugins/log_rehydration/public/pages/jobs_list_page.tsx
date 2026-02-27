/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  EuiBadge,
  EuiBasicTable,
  EuiBasicTableColumn,
  EuiButton,
  EuiButtonEmpty,
  EuiButtonIcon,
  EuiEmptyPrompt,
  EuiFlexGroup,
  EuiFlexItem,
  EuiHealth,
  EuiPanel,
  EuiProgress,
  EuiSpacer,
  EuiText,
  EuiTitle,
} from '@elastic/eui';
import { JobStatusResponse, RecentJob } from '../../common/types';

const STATUS_COLOR: Record<string, string> = {
  running: 'warning',
  success: 'success',
  failed: 'danger',
  pending: 'subdued',
};

interface JobsListPageProps {
  jobs: RecentJob[];
  runningStatuses: Record<string, JobStatusResponse>;
  onCreateJob: () => void;
  onRerun: (job: RecentJob) => void;
  onCancelJob: (jobId: string) => void;
}

export const JobsListPage: React.FC<JobsListPageProps> = ({
  jobs,
  runningStatuses,
  onCreateJob,
  onRerun,
  onCancelJob,
}) => {
  // Running jobs first, then the rest
  const allJobs = [
    ...jobs.filter((j) => j.status === 'running'),
    ...jobs.filter((j) => j.status !== 'running'),
  ];

  const columns: Array<EuiBasicTableColumn<RecentJob>> = [
    {
      field: 'jobId',
      name: 'Job ID',
      render: (id: string) => <code style={{ fontSize: 12 }}>{id}</code>,
      width: '160px',
    },
    {
      field: 'tableName',
      name: 'Table',
      render: (name: string) => <code style={{ fontSize: 12 }}>{name}</code>,
    },
    {
      field: 'timeRange',
      name: 'Time Range',
    },
    {
      field: 'estimatedRows',
      name: 'Rows',
      render: (r: string) => (
        <EuiText size="s">
          <span>{r}</span>
        </EuiText>
      ),
    },
    {
      field: 'indexName',
      name: 'Target Index',
      render: (name: string) => <code style={{ fontSize: 12 }}>{name}</code>,
    },
    {
      field: 'duration',
      name: 'Duration',
      render: (d: string) => (
        <EuiText size="s" color="subdued">
          <span>{d || '—'}</span>
        </EuiText>
      ),
    },
    {
      field: 'status',
      name: 'Status',
      width: '260px',
      render: (status: string, job: RecentJob) => {
        const live = runningStatuses[job.jobId];
        const pct = live?.progressPct ?? 0;
        const phase = live?.currentPhase;
        return (
          <div style={{ width: '100%' }}>
            <EuiFlexGroup gutterSize="s" alignItems="center" responsive={false}>
              <EuiFlexItem grow={false}>
                <EuiHealth color={STATUS_COLOR[status] || 'subdued'}>{status}</EuiHealth>
              </EuiFlexItem>
              {status === 'running' && (
                <EuiFlexItem grow={false}>
                  <EuiBadge color="hollow">{pct}%</EuiBadge>
                </EuiFlexItem>
              )}
            </EuiFlexGroup>
            {status === 'running' && (
              <>
                {phase && (
                  <EuiText size="xs" color="subdued" style={{ marginTop: 2, marginBottom: 3 }}>
                    <span>{phase}</span>
                  </EuiText>
                )}
                <EuiProgress value={pct} max={100} size="s" color="primary" />
              </>
            )}
          </div>
        );
      },
    },
    {
      field: 'submittedAt',
      name: 'Submitted',
      render: (ts: string) => (
        <EuiText size="s" color="subdued">
          <span>{new Date(ts).toLocaleString()}</span>
        </EuiText>
      ),
    },
    {
      name: 'Actions',
      actions: [
        {
          render: (job: RecentJob) => (
            <EuiFlexGroup gutterSize="xs" responsive={false}>
              <EuiFlexItem grow={false}>
                <EuiButtonEmpty size="xs" iconType="refresh" onClick={() => onRerun(job)}>
                  Rerun
                </EuiButtonEmpty>
              </EuiFlexItem>
              {job.status === 'running' && (
                <EuiFlexItem grow={false}>
                  <EuiButtonIcon
                    size="s"
                    iconType="cross"
                    color="danger"
                    aria-label="Cancel job"
                    onClick={() => onCancelJob(job.jobId)}
                  />
                </EuiFlexItem>
              )}
            </EuiFlexGroup>
          ),
        },
      ],
    },
  ];

  return (
    <div className="logRehydrationApp__listWrap">
      {/* ── Header ── */}
      <EuiFlexGroup
        alignItems="center"
        justifyContent="spaceBetween"
        responsive={false}
        style={{ marginBottom: 32 }}
      >
        <EuiFlexItem grow={false}>
          <EuiTitle size="l">
            <h1>Log Rehydration</h1>
          </EuiTitle>
          <EuiSpacer size="xs" />
          <EuiText color="subdued" size="s">
            <p>
              Replay historical logs from S3 Iceberg / Glue tables into OpenSearch for ad-hoc
              analysis
            </p>
          </EuiText>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill color="primary" iconType="plusInCircle" onClick={onCreateJob} size="m">
            Create Rehydration Job
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>

      {/* ── Jobs table ── */}
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem grow={false}>
          <EuiTitle size="xs">
            <h2>Jobs</h2>
          </EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiText size="s" color="subdued">
            <span>{allJobs.length} jobs</span>
          </EuiText>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer size="m" />

      {allJobs.length === 0 ? (
        <EuiEmptyPrompt
          iconType="indexEdit"
          title={<h2>No rehydration jobs yet</h2>}
          body={<p>Create your first job to replay historical logs from S3 into OpenSearch.</p>}
          actions={
            <EuiButton fill color="primary" iconType="plusInCircle" onClick={onCreateJob}>
              Create Rehydration Job
            </EuiButton>
          }
        />
      ) : (
        <EuiPanel hasBorder paddingSize="none" style={{ overflow: 'hidden' }}>
          <EuiBasicTable
            items={allJobs}
            columns={columns}
            rowProps={(job) => ({
              className: job.status === 'running' ? 'logRehydrationApp__runningRow' : '',
            })}
          />
        </EuiPanel>
      )}

      <EuiSpacer size="xxl" />
    </div>
  );
};
