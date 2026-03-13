/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ExperimentRun {
  suite_name: string;
  run_id: string;
  status: string;
  case_count: number;
  start_time: string;
  end_time: string;
  service_name: string;
  metadata: Record<string, string>;
  trace_id: string;
  span_id: string;
}

export interface ExperimentCase {
  case_id: string;
  case_name: string;
  status: string;
  input: string;
  output: string;
  expected: string;
  scores: Record<string, number>;
  trace_id: string;
  span_id: string;
  linked_trace_id?: string;
  linked_span_id?: string;
}

export interface ScoreSummary {
  name: string;
  avg: number;
  min: number;
  max: number;
  count: number;
}

export interface ExperimentDetail {
  run: ExperimentRun;
  cases: ExperimentCase[];
  score_summaries: ScoreSummary[];
}

export interface ComparisonData {
  baseline: ExperimentDetail;
  candidate: ExperimentDetail;
  score_deltas: Record<string, number>;
  case_comparisons: CaseComparison[];
}

export interface CaseComparison {
  case_id: string;
  case_name: string;
  baseline_scores: Record<string, number>;
  candidate_scores: Record<string, number>;
  score_deltas: Record<string, number>;
  regression: boolean;
  improvement: boolean;
}
