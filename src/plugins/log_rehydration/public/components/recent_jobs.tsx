/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  EuiAccordion,
  EuiBadge,
  EuiBasicTable,
  EuiButtonEmpty,
  EuiCode,
  EuiFlexGroup,
  EuiFlexItem,
  EuiHealth,
  EuiIcon,
  EuiPanel,
  EuiTitle,
} from '@elastic/eui';
import { RecentJob } from '../../common/types';

interface RecentJobsProps {
  jobs: RecentJob[];
  onRerun?: (job: RecentJob) => void;
}

const STATUS_COLOR: Record<string, string> = {
  success: 'success',
  running: 'primary',
  failed: 'danger',
  pending: 'subdued',
};

export const RecentJobs: React.FC<RecentJobsProps> = ({ jobs, onRerun }) => {
  const columns = [
    {
      field: 'jobId',
      name: 'Job ID',
      render: (v: string) => <EuiCode>{v}</EuiCode>,
    },
    {
      field: 'tableName',
      name: 'Table',
      render: (v: string) => <EuiCode>{v}</EuiCode>,
    },
    { field: 'timeRange', name: 'Time Range' },
    { field: 'estimatedRows', name: 'Rows' },
    {
      field: 'indexName',
      name: 'Target Index',
      render: (v: string) => <EuiCode>{v}</EuiCode>,
    },
    { field: 'duration', name: 'Duration' },
    {
      field: 'status',
      name: 'Status',
      render: (v: string) => <EuiHealth color={STATUS_COLOR[v] || 'subdued'}>{v}</EuiHealth>,
    },
    {
      field: 'submittedAt',
      name: 'Submitted',
      render: (v: string) => new Date(v).toLocaleString(),
    },
    {
      name: 'Actions',
      render: (job: RecentJob) => (
        <EuiFlexGroup gutterSize="s" responsive={false}>
          <EuiFlexItem grow={false}>
            <EuiButtonEmpty size="xs" iconType="inspect">
              View
            </EuiButtonEmpty>
          </EuiFlexItem>
          {onRerun && (
            <EuiFlexItem grow={false}>
              <EuiButtonEmpty size="xs" iconType="refresh" onClick={() => onRerun(job)}>
                Rerun
              </EuiButtonEmpty>
            </EuiFlexItem>
          )}
        </EuiFlexGroup>
      ),
    },
  ];

  const buttonContent = (
    <EuiFlexGroup gutterSize="s" alignItems="center" responsive={false}>
      <EuiFlexItem grow={false}>
        <EuiIcon type="list" />
      </EuiFlexItem>
      <EuiFlexItem>
        <EuiTitle size="xs">
          <span>Recent Jobs</span>
        </EuiTitle>
      </EuiFlexItem>
      <EuiFlexItem grow={false}>
        <EuiBadge color="hollow">{jobs.length} jobs</EuiBadge>
      </EuiFlexItem>
    </EuiFlexGroup>
  );

  return (
    <EuiAccordion id="recent-jobs" buttonContent={buttonContent} initialIsOpen paddingSize="l">
      <EuiPanel color="subdued" paddingSize="none" hasBorder>
        <EuiBasicTable
          items={jobs}
          columns={columns}
          rowProps={(job: RecentJob) => ({
            style:
              job.status === 'running'
                ? { background: 'rgba(0,119,204,0.06)' }
                : job.status === 'failed'
                ? { background: 'rgba(224,82,96,0.04)' }
                : {},
          })}
        />
      </EuiPanel>
    </EuiAccordion>
  );
};
