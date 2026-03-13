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
  EuiIcon,
  EuiEmptyPrompt,
} from '@elastic/eui';
import { useHistory, useLocation } from 'react-router-dom';
import { useOpenSearchDashboards } from '../../../../../opensearch_dashboards_react/public';
import { AgentTracesServices } from '../../../types';
import { useExperimentComparison } from './hooks/use_experiments';
import { CaseComparison } from './types';

const formatScore = (value: number): string => {
  return (value * 100).toFixed(1) + '%';
};

const formatDelta = (delta: number): string => {
  const sign = delta >= 0 ? '+' : '';
  return sign + (delta * 100).toFixed(1) + '%';
};

const DeltaBadge: React.FC<{ delta: number }> = ({ delta }) => {
  if (Math.abs(delta) < 0.001) {
    return <EuiBadge color="hollow">0.0%</EuiBadge>;
  }
  if (delta > 0) {
    return (
      <EuiBadge color="#017D73" iconType="sortUp">
        {formatDelta(delta)}
      </EuiBadge>
    );
  }
  return (
    <EuiBadge color="#BD271E" iconType="sortDown">
      {formatDelta(delta)}
    </EuiBadge>
  );
};

const OverallScoreComparison: React.FC<{
  scoreDeltas: Record<string, number>;
  baselineSummaries: Array<{ name: string; avg: number }>;
  candidateSummaries: Array<{ name: string; avg: number }>;
}> = ({ scoreDeltas, baselineSummaries, candidateSummaries }) => {
  const bMap = new Map(baselineSummaries.map((s) => [s.name, s.avg]));
  const cMap = new Map(candidateSummaries.map((s) => [s.name, s.avg]));
  const names = Object.keys(scoreDeltas).sort();

  return (
    <EuiFlexGroup gutterSize="m" wrap responsive>
      {names.map((name) => {
        const delta = scoreDeltas[name];
        const bAvg = bMap.get(name) ?? 0;
        const cAvg = cMap.get(name) ?? 0;
        const bg = Math.abs(delta) < 0.001 ? '#f5f7fa' : delta > 0 ? '#f0faf8' : '#fdf2f1';

        return (
          <EuiFlexItem key={name} grow={false} style={{ minWidth: 180 }}>
            <EuiPanel paddingSize="m" hasBorder style={{ borderRadius: 8, background: bg }}>
              <EuiText size="xs" color="subdued">
                <strong>{name}</strong>
              </EuiText>
              <EuiSpacer size="xs" />
              <EuiFlexGroup gutterSize="s" alignItems="center" responsive={false}>
                <EuiFlexItem grow={false}>
                  <EuiText size="s">{formatScore(bAvg)}</EuiText>
                </EuiFlexItem>
                <EuiFlexItem grow={false}>
                  <EuiIcon type="arrowRight" size="s" color="subdued" />
                </EuiFlexItem>
                <EuiFlexItem grow={false}>
                  <EuiText size="s">
                    <strong>{formatScore(cAvg)}</strong>
                  </EuiText>
                </EuiFlexItem>
              </EuiFlexGroup>
              <EuiSpacer size="xs" />
              <DeltaBadge delta={delta} />
            </EuiPanel>
          </EuiFlexItem>
        );
      })}
    </EuiFlexGroup>
  );
};

export const ExperimentComparison: React.FC = () => {
  const { services } = useOpenSearchDashboards<AgentTracesServices>();
  const history = useHistory();
  const location = useLocation();

  const params = new URLSearchParams(location.search);
  const baselineRunId = params.get('baseline') || undefined;
  const candidateRunId = params.get('candidate') || undefined;

  const { comparison, loading, error } = useExperimentComparison(
    services.http,
    baselineRunId,
    candidateRunId
  );

  const allScoreNames = useMemo(() => {
    if (!comparison) return [];
    const names = new Set<string>();
    for (const c of comparison.case_comparisons) {
      for (const name of Object.keys(c.score_deltas)) {
        names.add(name);
      }
    }
    return Array.from(names).sort();
  }, [comparison]);

  const columns: Array<EuiBasicTableColumn<CaseComparison>> = [
    {
      field: 'case_name',
      name: 'Test Case',
      sortable: true,
      width: '180px',
      render: (name: string, item: CaseComparison) => (
        <EuiText size="s">
          <strong>{name || item.case_id.substring(0, 16)}</strong>
        </EuiText>
      ),
    },
    {
      name: 'Status',
      width: '120px',
      render: (item: CaseComparison) => {
        if (item.regression) return <EuiHealth color="danger">Regression</EuiHealth>;
        if (item.improvement) return <EuiHealth color="success">Improved</EuiHealth>;
        return <EuiHealth color="subdued">No change</EuiHealth>;
      },
    },
    ...allScoreNames.map(
      (scoreName): EuiBasicTableColumn<CaseComparison> => ({
        name: scoreName,
        width: '160px',
        render: (item: CaseComparison) => {
          const bVal = item.baseline_scores[scoreName];
          const cVal = item.candidate_scores[scoreName];
          const delta = item.score_deltas[scoreName];

          return (
            <EuiFlexGroup gutterSize="xs" direction="column" responsive={false}>
              <EuiFlexItem>
                <EuiText size="xs">
                  {bVal !== undefined ? formatScore(bVal) : '\u2014'} {'\u2192'}{' '}
                  {cVal !== undefined ? formatScore(cVal) : '\u2014'}
                </EuiText>
              </EuiFlexItem>
              <EuiFlexItem>{delta !== undefined ? <DeltaBadge delta={delta} /> : null}</EuiFlexItem>
            </EuiFlexGroup>
          );
        },
      })
    ),
  ];

  if (loading) {
    return (
      <EuiEmptyPrompt
        icon={<EuiLoadingSpinner size="xl" />}
        title={<h3>Loading comparison...</h3>}
      />
    );
  }

  if (!baselineRunId || !candidateRunId) {
    return (
      <>
        <EuiButtonEmpty iconType="arrowLeft" size="xs" onClick={() => history.push('/')}>
          Back to experiments
        </EuiButtonEmpty>
        <EuiSpacer size="s" />
        <EuiCallOut title="Missing parameters" color="warning" iconType="alert">
          <p>Please select two experiments to compare from the experiments list.</p>
        </EuiCallOut>
      </>
    );
  }

  if (error || !comparison) {
    return (
      <>
        <EuiButtonEmpty iconType="arrowLeft" size="xs" onClick={() => history.push('/')}>
          Back to experiments
        </EuiButtonEmpty>
        <EuiSpacer size="s" />
        <EuiCallOut title="Error" color="danger" iconType="alert">
          <p>{error || 'Failed to load comparison data'}</p>
        </EuiCallOut>
      </>
    );
  }

  const regressionCount = comparison.case_comparisons.filter((c) => c.regression).length;
  const improvementCount = comparison.case_comparisons.filter((c) => c.improvement).length;

  return (
    <>
      {/* Header row: back + title */}
      <EuiFlexGroup alignItems="center" gutterSize="s" responsive={false}>
        <EuiFlexItem grow={false}>
          <EuiButtonEmpty iconType="arrowLeft" size="xs" onClick={() => history.push('/')}>
            Back
          </EuiButtonEmpty>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiTitle size="m">
            <h1>Experiment Comparison</h1>
          </EuiTitle>
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiSpacer size="xs" />

      {/* Baseline → Candidate badges */}
      <EuiFlexGroup
        gutterSize="s"
        alignItems="center"
        responsive={false}
        style={{ paddingLeft: 4 }}
      >
        <EuiFlexItem grow={false}>
          <EuiBadge color="hollow">{comparison.baseline.run.suite_name}</EuiBadge>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiText size="xs" color="subdued">
            <code>{comparison.baseline.run.run_id.substring(0, 12)}</code>
          </EuiText>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiIcon type="arrowRight" color="subdued" />
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiBadge color="primary">{comparison.candidate.run.suite_name}</EuiBadge>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiText size="xs" color="subdued">
            <code>{comparison.candidate.run.run_id.substring(0, 12)}</code>
          </EuiText>
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiSpacer size="m" />

      {/* Stats */}
      <EuiPanel paddingSize="m" hasBorder style={{ borderRadius: 8, background: '#f5f7fa' }}>
        <EuiFlexGroup gutterSize="xl" responsive={false}>
          <EuiFlexItem>
            <EuiText size="xs" color="subdued">
              Total Cases
            </EuiText>
            <EuiTitle size="s">
              <span>{comparison.case_comparisons.length}</span>
            </EuiTitle>
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiText size="xs" color="subdued">
              Improved
            </EuiText>
            <EuiTitle size="s">
              <span style={{ color: '#017D73' }}>{improvementCount}</span>
            </EuiTitle>
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiText size="xs" color="subdued">
              Regressed
            </EuiText>
            <EuiTitle size="s">
              <span style={{ color: regressionCount > 0 ? '#BD271E' : undefined }}>
                {regressionCount}
              </span>
            </EuiTitle>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiPanel>

      <EuiSpacer size="m" />

      {/* Score comparison cards */}
      <EuiTitle size="xs">
        <h2>Score Comparison</h2>
      </EuiTitle>
      <EuiSpacer size="xs" />
      <OverallScoreComparison
        scoreDeltas={comparison.score_deltas}
        baselineSummaries={comparison.baseline.score_summaries}
        candidateSummaries={comparison.candidate.score_summaries}
      />

      <EuiSpacer size="m" />

      {/* Per-case table */}
      <EuiTitle size="xs">
        <h2>Per-Case Comparison</h2>
      </EuiTitle>
      <EuiSpacer size="xs" />

      {regressionCount > 0 && (
        <>
          <EuiCallOut
            title={`${regressionCount} case${regressionCount > 1 ? 's' : ''} regressed`}
            color="danger"
            iconType="alert"
            size="s"
          />
          <EuiSpacer size="xs" />
        </>
      )}

      <EuiPanel paddingSize="none" hasBorder style={{ borderRadius: 8, overflow: 'hidden' }}>
        <EuiBasicTable
          items={comparison.case_comparisons}
          columns={columns}
          rowProps={(item: CaseComparison) => ({
            style: item.regression
              ? { backgroundColor: '#fdf2f1' }
              : item.improvement
              ? { backgroundColor: '#f0faf8' }
              : {},
          })}
          noItemsMessage="No cases to compare"
        />
      </EuiPanel>
    </>
  );
};
