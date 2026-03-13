/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  EuiBasicTable,
  EuiBasicTableColumn,
  EuiBadge,
  EuiButton,
  EuiButtonEmpty,
  EuiButtonIcon,
  EuiFlexGroup,
  EuiFlexItem,
  EuiHealth,
  EuiLoadingSpinner,
  EuiPanel,
  EuiSpacer,
  EuiText,
  EuiTitle,
  EuiCallOut,
  EuiToolTip,
  EuiIcon,
  EuiEmptyPrompt,
} from '@elastic/eui';
import { useHistory } from 'react-router-dom';
import { useOpenSearchDashboards } from '../../../../../opensearch_dashboards_react/public';
import { AgentTracesServices } from '../../../types';
import { useExperiments } from './hooks/use_experiments';
import { ExperimentRun } from './types';

const STATUS_COLORS: Record<string, string> = {
  pass: 'success',
  success: 'success',
  fail: 'danger',
  failure: 'danger',
  error: 'danger',
  mixed: 'warning',
};

const formatTimestamp = (ts: string): string => {
  if (!ts) return '\u2014';
  try {
    return new Date(ts).toLocaleString();
  } catch {
    return ts;
  }
};

export const ExperimentsList: React.FC = () => {
  const { services } = useOpenSearchDashboards<AgentTracesServices>();
  const history = useHistory();
  const { experiments, loading, error, refresh } = useExperiments(services.http);

  const [selectedItems, setSelectedItems] = useState<ExperimentRun[]>([]);

  const canCompare = selectedItems.length === 2;

  const handleCompare = () => {
    if (!canCompare) return;
    const [baseline, candidate] = selectedItems;
    history.push(
      `/compare?baseline=${encodeURIComponent(baseline.run_id)}&candidate=${encodeURIComponent(
        candidate.run_id
      )}`
    );
  };

  const handleViewDetail = (run: ExperimentRun) => {
    history.push(`/detail/${encodeURIComponent(run.run_id)}`);
  };

  const columns: Array<EuiBasicTableColumn<ExperimentRun>> = [
    {
      field: 'suite_name',
      name: 'Experiment',
      sortable: true,
      render: (name: string) => (
        <EuiText size="s">
          <strong>{name || '\u2014'}</strong>
        </EuiText>
      ),
    },
    {
      field: 'run_id',
      name: 'Run ID',
      sortable: true,
      width: '160px',
      render: (runId: string) => (
        <EuiToolTip content={runId}>
          <EuiText size="xs" color="subdued">
            <code>{runId ? runId.substring(0, 16) : '\u2014'}</code>
          </EuiText>
        </EuiToolTip>
      ),
    },
    {
      field: 'status',
      name: 'Status',
      sortable: true,
      width: '100px',
      render: (status: string) => {
        const color = STATUS_COLORS[status?.toLowerCase()] || 'subdued';
        return <EuiHealth color={color}>{status || 'unknown'}</EuiHealth>;
      },
    },
    {
      field: 'case_count',
      name: 'Cases',
      sortable: true,
      width: '70px',
      align: 'center' as const,
    },
    {
      field: 'service_name',
      name: 'Service',
      sortable: true,
      truncateText: true,
      render: (name: string) => (
        <EuiText size="xs" color="subdued">
          {name || '\u2014'}
        </EuiText>
      ),
    },
    {
      field: 'start_time',
      name: 'Started',
      sortable: true,
      width: '170px',
      render: (ts: string) => (
        <EuiText size="xs" color="subdued">
          {formatTimestamp(ts)}
        </EuiText>
      ),
    },
    {
      name: '',
      width: '40px',
      align: 'center' as const,
      render: (run: ExperimentRun) => (
        <EuiToolTip content="View run details">
          <EuiButtonIcon
            iconType="arrowRight"
            aria-label={`View ${run.suite_name}`}
            onClick={() => handleViewDetail(run)}
            color="text"
            size="s"
          />
        </EuiToolTip>
      ),
    },
  ];

  const selection = {
    onSelectionChange: (items: ExperimentRun[]) => setSelectedItems(items),
    selectable: () => true,
    selectableMessage: (selectable: boolean) => (selectable ? 'Select for comparison' : ''),
  };

  if (loading) {
    return (
      <EuiEmptyPrompt
        icon={<EuiLoadingSpinner size="xl" />}
        title={<h3>Loading experiments...</h3>}
      />
    );
  }

  return (
    <>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween" responsive={false}>
        <EuiFlexItem grow={false}>
          <EuiFlexGroup alignItems="center" gutterSize="s" responsive={false}>
            <EuiFlexItem grow={false}>
              <EuiIcon type="beaker" size="l" color="subdued" />
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiTitle size="s">
                <h1>Experiment Runs</h1>
              </EuiTitle>
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiText size="xs" color="subdued">
                Select 2 runs to compare
              </EuiText>
            </EuiFlexItem>
          </EuiFlexGroup>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiFlexGroup gutterSize="s" responsive={false}>
            <EuiFlexItem grow={false}>
              <EuiButton
                onClick={handleCompare}
                isDisabled={!canCompare}
                fill
                iconType="diff"
                size="s"
              >
                Compare ({selectedItems.length}/2)
              </EuiButton>
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiButtonEmpty onClick={refresh} iconType="refresh" size="s">
                Refresh
              </EuiButtonEmpty>
            </EuiFlexItem>
          </EuiFlexGroup>
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiSpacer size="s" />

      {error && (
        <>
          <EuiCallOut title="Error loading experiments" color="danger" iconType="alert">
            <p>{error}</p>
          </EuiCallOut>
          <EuiSpacer size="s" />
        </>
      )}

      {experiments.length === 0 && !error ? (
        <EuiPanel paddingSize="l" hasBorder style={{ borderRadius: 8 }}>
          <EuiEmptyPrompt
            iconType="beaker"
            title={<h3>No experiments found</h3>}
            body={
              <p>
                Run an experiment using the SDK to see results here.
                <br />
                Use <code>evaluate()</code> or <code>Experiment</code> to send experiment data.
              </p>
            }
          />
        </EuiPanel>
      ) : (
        <EuiPanel paddingSize="none" hasBorder style={{ borderRadius: 8, overflow: 'hidden' }}>
          <EuiBasicTable
            items={experiments}
            columns={columns}
            itemId="run_id"
            isSelectable={true}
            selection={selection}
            hasActions={true}
            noItemsMessage="No experiments found"
          />
        </EuiPanel>
      )}
    </>
  );
};
