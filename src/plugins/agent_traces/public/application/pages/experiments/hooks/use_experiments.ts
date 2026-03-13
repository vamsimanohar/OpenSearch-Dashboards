/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { HttpStart } from 'opensearch-dashboards/public';
import { ExperimentRun, ExperimentCase, ExperimentDetail, ScoreSummary } from '../types';

const SPAN_INDEX = 'otel-v1-apm-span-*';

interface UseExperimentsResult {
  experiments: ExperimentRun[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

interface UseExperimentDetailResult {
  detail: ExperimentDetail | null;
  loading: boolean;
  error: string | null;
}

// Field paths as stored by Data Prepper in the otel-v1-apm-span index.
// OTel span attributes are flattened under `attributes.*` with dot-delimited keys.
const ATTR = {
  SUITE_NAME: 'attributes.test.suite.name',
  SUITE_RUN_ID: 'attributes.test.suite.run.id',
  SUITE_RUN_STATUS: 'attributes.test.suite.run.status',
  CASE_ID: 'attributes.test.case.id',
  CASE_NAME: 'attributes.test.case.name',
  CASE_STATUS: 'attributes.test.case.result.status',
  CASE_INPUT: 'attributes.test.case.input',
  CASE_OUTPUT: 'attributes.test.case.output',
  CASE_EXPECTED: 'attributes.test.case.expected',
} as const;

// Query OpenSearch directly via the http service (console proxy)
async function queryOpenSearch(http: HttpStart, body: object): Promise<any> {
  return http.post(`/api/console/proxy`, {
    query: {
      path: `/${SPAN_INDEX}/_search`,
      method: 'POST',
    },
    body: JSON.stringify(body),
  });
}

function getAttr(source: Record<string, any>, path: string): string {
  // attributes are stored as a flat dict, e.g. source.attributes['test.suite.name']
  // but Data Prepper flattens to source['attributes.test.suite.name']
  // Try both patterns
  const val = source[path];
  if (val !== undefined && val !== null) return String(val);

  // Try nested: source.attributes['test.suite.name']
  if (path.startsWith('attributes.')) {
    const key = path.substring('attributes.'.length);
    const attrs = source.attributes;
    if (attrs && typeof attrs === 'object') {
      const nested = attrs[key];
      if (nested !== undefined && nested !== null) return String(nested);
    }
  }

  return '';
}

function parseExperimentRunFromHit(hit: any): ExperimentRun | null {
  const source = hit._source || {};

  const suiteName = getAttr(source, ATTR.SUITE_NAME);
  const runId = getAttr(source, ATTR.SUITE_RUN_ID);
  const status = getAttr(source, ATTR.SUITE_RUN_STATUS);
  const startTime = source.startTime || '';
  const endTime = source.endTime || '';
  const traceId = source.traceId || '';
  const spanId = source.spanId || '';
  const serviceName = source.serviceName || '';

  if (!suiteName && !runId) return null;

  // Extract metadata attributes (test.suite.metadata.*)
  const metadata: Record<string, string> = {};
  const attrs = source.attributes || {};
  if (typeof attrs === 'object') {
    for (const [key, value] of Object.entries(attrs)) {
      if (key.startsWith('test.suite.metadata.')) {
        const metaKey = key.substring('test.suite.metadata.'.length);
        metadata[metaKey] = String(value);
      }
    }
  }

  return {
    suite_name: suiteName,
    run_id: runId,
    status,
    case_count: 0,
    start_time: startTime,
    end_time: endTime,
    service_name: serviceName,
    metadata,
    trace_id: traceId,
    span_id: spanId,
  };
}

function parseCaseFromHit(hit: any): ExperimentCase | null {
  const source = hit._source || {};

  const caseId = getAttr(source, ATTR.CASE_ID);
  const caseName = getAttr(source, ATTR.CASE_NAME);
  const status = getAttr(source, ATTR.CASE_STATUS);
  const input = getAttr(source, ATTR.CASE_INPUT);
  const output = getAttr(source, ATTR.CASE_OUTPUT);
  const expected = getAttr(source, ATTR.CASE_EXPECTED);
  const traceId = source.traceId || '';
  const spanId = source.spanId || '';

  if (!caseId) return null;

  // Extract scores from events
  const scores: Record<string, number> = {};
  const events = source.events || [];
  for (const event of events) {
    if (event.name === 'gen_ai.evaluation.result') {
      const eventAttrs = event.attributes || {};
      const scoreName = eventAttrs['gen_ai.evaluation.name'] || '';
      const scoreValue = eventAttrs['gen_ai.evaluation.score.value'];
      if (scoreName && scoreValue !== undefined) {
        scores[scoreName] = Number(scoreValue);
      }
    }
  }

  // Extract linked trace from span links
  let linkedTraceId: string | undefined;
  let linkedSpanId: string | undefined;
  const links = source.links || [];
  if (links.length > 0) {
    linkedTraceId = links[0].traceId;
    linkedSpanId = links[0].spanId;
  }

  return {
    case_id: caseId,
    case_name: caseName,
    status,
    input,
    output,
    expected,
    scores,
    trace_id: traceId,
    span_id: spanId,
    linked_trace_id: linkedTraceId,
    linked_span_id: linkedSpanId,
  };
}

function computeScoreSummaries(cases: ExperimentCase[]): ScoreSummary[] {
  const scoreMap = new Map<string, number[]>();

  for (const c of cases) {
    for (const [name, value] of Object.entries(c.scores)) {
      if (!scoreMap.has(name)) {
        scoreMap.set(name, []);
      }
      scoreMap.get(name)!.push(value);
    }
  }

  const summaries: ScoreSummary[] = [];
  for (const [name, values] of scoreMap.entries()) {
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    summaries.push({
      name,
      avg,
      min: Math.min(...values),
      max: Math.max(...values),
      count: values.length,
    });
  }

  return summaries.sort((a, b) => a.name.localeCompare(b.name));
}

export const useExperiments = (http: HttpStart | undefined): UseExperimentsResult => {
  const [experiments, setExperiments] = useState<ExperimentRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchExperiments = useCallback(async () => {
    if (!http) return;
    setLoading(true);
    setError(null);

    try {
      const response = await queryOpenSearch(http, {
        size: 200,
        query: {
          bool: {
            must: [{ exists: { field: ATTR.SUITE_NAME } }, { term: { parentSpanId: '' } }],
          },
        },
        sort: [{ startTime: { order: 'desc' } }],
      });

      const hits = response?.hits?.hits || [];
      const runs: ExperimentRun[] = [];

      for (const hit of hits) {
        const run = parseExperimentRunFromHit(hit);
        if (run) runs.push(run);
      }

      // For each run, count case spans
      if (runs.length > 0) {
        const runIds = runs.map((r) => r.run_id).filter(Boolean);
        if (runIds.length > 0) {
          const countResponse = await queryOpenSearch(http, {
            size: 0,
            query: {
              bool: {
                must: [
                  { exists: { field: ATTR.CASE_ID } },
                  { terms: { [ATTR.SUITE_RUN_ID]: runIds } },
                ],
              },
            },
            aggs: {
              by_run: {
                terms: { field: ATTR.SUITE_RUN_ID, size: 200 },
              },
            },
          });

          const buckets = countResponse?.aggregations?.by_run?.buckets || [];
          const countMap = new Map<string, number>();
          for (const bucket of buckets) {
            countMap.set(bucket.key, bucket.doc_count);
          }
          for (const run of runs) {
            run.case_count = countMap.get(run.run_id) || 0;
          }
        }
      }

      setExperiments(runs);
    } catch (err) {
      setError((err as Error).message || 'Failed to fetch experiments');
    } finally {
      setLoading(false);
    }
  }, [http]);

  useEffect(() => {
    fetchExperiments();
  }, [fetchExperiments]);

  return { experiments, loading, error, refresh: fetchExperiments };
};

export const useExperimentDetail = (
  http: HttpStart | undefined,
  runId: string | undefined
): UseExperimentDetailResult => {
  const [detail, setDetail] = useState<ExperimentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!http || !runId) return;

    const fetchDetail = async () => {
      setLoading(true);
      setError(null);

      try {
        // Get the suite root span
        const suiteResponse = await queryOpenSearch(http, {
          size: 1,
          query: {
            bool: {
              must: [{ term: { [ATTR.SUITE_RUN_ID]: runId } }, { term: { parentSpanId: '' } }],
            },
          },
        });

        const suiteHit = suiteResponse?.hits?.hits?.[0];
        const run = suiteHit ? parseExperimentRunFromHit(suiteHit) : null;

        if (!run) {
          setError('Experiment run not found');
          setLoading(false);
          return;
        }

        // Get all case spans for this run
        const casesResponse = await queryOpenSearch(http, {
          size: 500,
          query: {
            bool: {
              must: [{ exists: { field: ATTR.CASE_ID } }, { term: { [ATTR.SUITE_RUN_ID]: runId } }],
            },
          },
          sort: [{ startTime: { order: 'asc' } }],
        });

        const caseHits = casesResponse?.hits?.hits || [];
        const cases: ExperimentCase[] = [];
        for (const hit of caseHits) {
          const c = parseCaseFromHit(hit);
          if (c) cases.push(c);
        }

        run.case_count = cases.length;

        setDetail({
          run,
          cases,
          score_summaries: computeScoreSummaries(cases),
        });
      } catch (err) {
        setError((err as Error).message || 'Failed to fetch experiment detail');
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();
  }, [http, runId]);

  return { detail, loading, error };
};

export const useExperimentComparison = (
  http: HttpStart | undefined,
  baselineRunId: string | undefined,
  candidateRunId: string | undefined
) => {
  const baseline = useExperimentDetail(http, baselineRunId);
  const candidate = useExperimentDetail(http, candidateRunId);

  const comparison = useMemo(() => {
    if (!baseline.detail || !candidate.detail) return null;

    const baselineCaseMap = new Map(baseline.detail.cases.map((c) => [c.case_id, c]));
    const candidateCaseMap = new Map(candidate.detail.cases.map((c) => [c.case_id, c]));

    const allCaseIds = new Set([...baselineCaseMap.keys(), ...candidateCaseMap.keys()]);
    const caseComparisons = [];

    for (const caseId of allCaseIds) {
      const bc = baselineCaseMap.get(caseId);
      const cc = candidateCaseMap.get(caseId);

      const bScores = bc?.scores || {};
      const cScores = cc?.scores || {};
      const allScoreNames = new Set([...Object.keys(bScores), ...Object.keys(cScores)]);
      const deltas: Record<string, number> = {};
      let hasRegression = false;
      let hasImprovement = false;

      for (const name of allScoreNames) {
        const bVal = bScores[name] ?? 0;
        const cVal = cScores[name] ?? 0;
        const delta = cVal - bVal;
        deltas[name] = delta;
        if (delta < -0.01) hasRegression = true;
        if (delta > 0.01) hasImprovement = true;
      }

      caseComparisons.push({
        case_id: caseId,
        case_name: bc?.case_name || cc?.case_name || caseId,
        baseline_scores: bScores,
        candidate_scores: cScores,
        score_deltas: deltas,
        regression: hasRegression,
        improvement: hasImprovement,
      });
    }

    // Overall score deltas
    const overallDeltas: Record<string, number> = {};
    const bSummMap = new Map(baseline.detail.score_summaries.map((s) => [s.name, s]));
    const cSummMap = new Map(candidate.detail.score_summaries.map((s) => [s.name, s]));
    const allNames = new Set([...bSummMap.keys(), ...cSummMap.keys()]);
    for (const name of allNames) {
      const bAvg = bSummMap.get(name)?.avg ?? 0;
      const cAvg = cSummMap.get(name)?.avg ?? 0;
      overallDeltas[name] = cAvg - bAvg;
    }

    return {
      baseline: baseline.detail,
      candidate: candidate.detail,
      score_deltas: overallDeltas,
      case_comparisons: caseComparisons,
    };
  }, [baseline.detail, candidate.detail]);

  return {
    comparison,
    loading: baseline.loading || candidate.loading,
    error: baseline.error || candidate.error,
  };
};
