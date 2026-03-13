/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import {
  EuiBasicTable,
  EuiBasicTableColumn,
  EuiBadge,
  EuiButtonEmpty,
  EuiCallOut,
  EuiFlexGroup,
  EuiFlexItem,
  EuiHealth,
  EuiLoadingSpinner,
  EuiPanel,
  EuiSpacer,
  EuiText,
  EuiTitle,
  EuiToolTip,
  EuiEmptyPrompt,
} from '@elastic/eui';
import { useHistory, useParams } from 'react-router-dom';
import { useOpenSearchDashboards } from '../../../../../opensearch_dashboards_react/public';
import { AgentTracesServices } from '../../../types';
import { useExperimentDetail } from './hooks/use_experiments';
import { ExperimentCase, ScoreSummary } from './types';

const STATUS_COLORS: Record<string, string> = {
  pass: 'success',
  fail: 'danger',
  error: 'danger',
};

const formatScore = (value: number): string => {
  return (value * 100).toFixed(1) + '%';
};

const getScoreColor = (value: number): string => {
  if (value >= 0.7) return '#017D73';
  if (value >= 0.4) return 'hollow';
  return '#BD271E';
};

const truncate = (text: string, max: number): string => {
  if (!text) return '\u2014';
  return text.length > max ? text.substring(0, max) + '\u2026' : text;
};

const ScoreSummaryCards: React.FC<{ summaries: ScoreSummary[] }> = ({ summaries }) => {
  if (summaries.length === 0) return null;

  return (
    <EuiFlexGroup gutterSize="s" wrap responsive alignItems="flexStart">
      {summaries.map((s) => (
        <EuiFlexItem key={s.name} grow={false}>
          <EuiPanel
            paddingSize="s"
            hasBorder
            style={{
              borderRadius: 8,
              background: s.avg >= 0.7 ? '#d4f0eb' : s.avg >= 0.4 ? '#edf1f5' : '#fce0dc',
            }}
          >
            <EuiText size="xs" color="subdued">
              {s.name}
            </EuiText>
            <EuiText
              size="s"
              color={s.avg >= 0.7 ? 'secondary' : s.avg >= 0.4 ? 'default' : 'danger'}
            >
              <strong>{formatScore(s.avg)}</strong>
            </EuiText>
            <EuiText size="xs" color="subdued">
              {formatScore(s.min)}–{formatScore(s.max)} &middot; {s.count}
            </EuiText>
          </EuiPanel>
        </EuiFlexItem>
      ))}
    </EuiFlexGroup>
  );
};

export const ExperimentDetail: React.FC = () => {
  const { services } = useOpenSearchDashboards<AgentTracesServices>();
  const history = useHistory();
  const { runId } = useParams<{ runId: string }>();
  const { detail, loading, error } = useExperimentDetail(services.http, runId);

  const scoreColumns = useMemo(() => {
    if (!detail?.cases?.length) return [];
    const allScoreNames = new Set<string>();
    for (const c of detail.cases) {
      for (const name of Object.keys(c.scores)) {
        allScoreNames.add(name);
      }
    }
    return Array.from(allScoreNames).sort();
  }, [detail]);

  const columns: Array<EuiBasicTableColumn<ExperimentCase>> = [
    {
      field: 'case_name',
      name: 'Test Case',
      sortable: true,
      width: '180px',
      render: (name: string, item: ExperimentCase) => (
        <EuiText size="s">
          <strong>{name || item.case_id.substring(0, 16)}</strong>
        </EuiText>
      ),
    },
    {
      field: 'status',
      name: 'Status',
      sortable: true,
      width: '80px',
      render: (status: string) => {
        const color = STATUS_COLORS[status?.toLowerCase()] || 'subdued';
        return <EuiHealth color={color}>{status || '\u2014'}</EuiHealth>;
      },
    },
    ...scoreColumns.map(
      (scoreName): EuiBasicTableColumn<ExperimentCase> => ({
        name: scoreName,
        width: '100px',
        sortable: true,
        render: (item: ExperimentCase) => {
          const value = item.scores[scoreName];
          if (value === undefined)
            return (
              <EuiText size="xs" color="subdued">
                {'\u2014'}
              </EuiText>
            );
          return <EuiBadge color={getScoreColor(value)}>{formatScore(value)}</EuiBadge>;
        },
      })
    ),
    {
      field: 'input',
      name: 'Input',
      width: '200px',
      render: (input: string) => (
        <EuiToolTip content={input || '\u2014'} anchorClassName="eui-textTruncate">
          <EuiText size="xs" color="subdued" className="eui-textTruncate">
            {truncate(input, 50)}
          </EuiText>
        </EuiToolTip>
      ),
    },
    {
      field: 'output',
      name: 'Output',
      width: '200px',
      render: (output: string) => (
        <EuiToolTip content={output || '\u2014'} anchorClassName="eui-textTruncate">
          <EuiText size="xs" color="subdued" className="eui-textTruncate">
            {truncate(output, 50)}
          </EuiText>
        </EuiToolTip>
      ),
    },
    {
      name: 'Trace',
      width: '60px',
      align: 'center' as const,
      render: (item: ExperimentCase) => {
        if (!item.linked_trace_id)
          return (
            <EuiText size="xs" color="subdued">
              {'\u2014'}
            </EuiText>
          );
        return (
          <EuiToolTip content="View linked trace">
            <EuiButtonEmpty
              size="xs"
              iconType="popout"
              onClick={() => {
                window.open(
                  `${window.location.origin}${window.location.pathname.replace(
                    /\/app\/agentTracesExperiments.*/,
                    '/app/agentTraces'
                  )}?traceId=${item.linked_trace_id}`,
                  '_blank'
                );
              }}
            >
              Trace
            </EuiButtonEmpty>
          </EuiToolTip>
        );
      },
    },
  ];

  if (loading) {
    return (
      <EuiEmptyPrompt
        icon={<EuiLoadingSpinner size="xl" />}
        title={<h3>Loading experiment...</h3>}
      />
    );
  }

  if (error || !detail) {
    return (
      <>
        <EuiButtonEmpty iconType="arrowLeft" size="xs" onClick={() => history.push('/')}>
          Back
        </EuiButtonEmpty>
        <EuiSpacer size="s" />
        <EuiCallOut title="Error" color="danger" iconType="alert">
          <p>{error || 'Experiment not found'}</p>
        </EuiCallOut>
      </>
    );
  }

  const { run, cases, score_summaries: scoreSummaries } = detail;
  const passCount = cases.filter(
    (c) => c.status?.toLowerCase() === 'pass' || c.status?.toLowerCase() === 'success'
  ).length;
  const failCount = cases.filter(
    (c) => c.status?.toLowerCase() === 'fail' || c.status?.toLowerCase() === 'failure'
  ).length;

  return (
    <>
      {/* Header */}
      <EuiFlexGroup alignItems="center" gutterSize="s" responsive={false}>
        <EuiFlexItem grow={false}>
          <EuiButtonEmpty iconType="arrowLeft" size="xs" onClick={() => history.push('/')}>
            Back
          </EuiButtonEmpty>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiTitle size="s">
            <h1>{run.suite_name || 'Experiment'}</h1>
          </EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiText size="xs" color="subdued">
            <code>{run.run_id}</code>
          </EuiText>
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiSpacer size="s" />

      {/* Stats row */}
      <EuiPanel
        paddingSize="none"
        hasBorder
        style={{ borderRadius: 8, background: '#edf1f5', padding: '12px 16px', flex: 'none' }}
      >
        <EuiFlexGroup gutterSize="xl" responsive={false}>
          <EuiFlexItem>
            <EuiText size="xs" color="subdued">
              Total Cases
            </EuiText>
            <EuiText size="s">
              <strong>{cases.length}</strong>
            </EuiText>
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiText size="xs" color="subdued">
              Passed
            </EuiText>
            <EuiText size="s" style={{ color: '#017D73' }}>
              <strong>{passCount}</strong>
            </EuiText>
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiText size="xs" color="subdued">
              Failed
            </EuiText>
            <EuiText size="s" style={{ color: failCount > 0 ? '#BD271E' : undefined }}>
              <strong>{failCount}</strong>
            </EuiText>
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiText size="xs" color="subdued">
              Service
            </EuiText>
            <EuiText size="s">
              <strong>{run.service_name || '\u2014'}</strong>
            </EuiText>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiPanel>

      <EuiSpacer size="s" />

      {/* Score summaries */}
      <ScoreSummaryCards summaries={scoreSummaries} />

      <EuiSpacer size="s" />

      {/* Test cases table */}
      <EuiPanel paddingSize="none" hasBorder style={{ borderRadius: 8, overflow: 'hidden' }}>
        <EuiBasicTable
          items={cases}
          columns={columns}
          rowProps={(item: ExperimentCase) => ({
            'data-test-subj': `caseRow-${item.case_id}`,
          })}
          noItemsMessage="No test cases found"
        />
      </EuiPanel>
    </>
  );
};
