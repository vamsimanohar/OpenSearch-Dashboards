# Experiments OpenSearch Queries

All queries target the `otel-v1-apm-span-*` index via the OSD console proxy (`/api/console/proxy`).

OTel span attributes are flattened by Data Prepper under `attributes.*` with dot-delimited keys.

## Field Paths

| Semantic Name | Index Field |
|---|---|
| Suite name | `attributes.test.suite.name` |
| Suite run ID | `attributes.test.suite.run.id` |
| Suite run status | `attributes.test.suite.run.status` |
| Case ID | `attributes.test.case.id` |
| Case name | `attributes.test.case.name` |
| Case result status | `attributes.test.case.result.status` |
| Case input | `attributes.test.case.input` |
| Case output | `attributes.test.case.output` |
| Case expected | `attributes.test.case.expected` |

Scores are stored as span events with `name: "gen_ai.evaluation.result"` and event attributes `gen_ai.evaluation.name` + `gen_ai.evaluation.score.value`.

Linked traces (from `score()` or `evaluate()`) are in the `links` array on each span.

---

## 1. List all experiment runs

Fetches the root suite spans (top-level, no parent).

```json
POST /otel-v1-apm-span-*/_search
{
  "size": 200,
  "query": {
    "bool": {
      "must": [
        { "exists": { "field": "attributes.test.suite.name" } },
        { "term": { "parentSpanId": "" } }
      ]
    }
  },
  "sort": [{ "startTime": { "order": "desc" } }]
}
```

## 2. Count cases per run (aggregation)

After fetching runs, counts how many case spans belong to each run ID.

```json
POST /otel-v1-apm-span-*/_search
{
  "size": 0,
  "query": {
    "bool": {
      "must": [
        { "exists": { "field": "attributes.test.case.id" } },
        { "terms": { "attributes.test.suite.run.id": ["run_abc123", "run_def456"] } }
      ]
    }
  },
  "aggs": {
    "by_run": {
      "terms": { "field": "attributes.test.suite.run.id", "size": 200 }
    }
  }
}
```

## 3. Get experiment detail (suite root span)

Fetches the single root span for a specific run.

```json
POST /otel-v1-apm-span-*/_search
{
  "size": 1,
  "query": {
    "bool": {
      "must": [
        { "term": { "attributes.test.suite.run.id": "run_abc123" } },
        { "term": { "parentSpanId": "" } }
      ]
    }
  }
}
```

## 4. Get all cases for a run

Fetches all case spans belonging to a specific run.

```json
POST /otel-v1-apm-span-*/_search
{
  "size": 500,
  "query": {
    "bool": {
      "must": [
        { "exists": { "field": "attributes.test.case.id" } },
        { "term": { "attributes.test.suite.run.id": "run_abc123" } }
      ]
    }
  },
  "sort": [{ "startTime": { "order": "asc" } }]
}
```

## 5. Comparison

Comparison does NOT require a separate query. It fetches detail for both runs (queries 3+4 above for each), then computes deltas client-side:

- Per-case: match cases by `case_id`, compute `candidate_score - baseline_score` for each scorer
- Overall: compute average score deltas across all cases
- Flag regressions (delta < -0.01) and improvements (delta > 0.01)

## Score Extraction

Scores are extracted from the `events` array on each case span:

```json
{
  "events": [
    {
      "name": "gen_ai.evaluation.result",
      "attributes": {
        "gen_ai.evaluation.name": "accuracy",
        "gen_ai.evaluation.score.value": 0.95
      }
    }
  ]
}
```

## Linked Traces

Linked traces (the actual LLM call being evaluated) are in the `links` array:

```json
{
  "links": [
    {
      "traceId": "abc123...",
      "spanId": "def456..."
    }
  ]
}
```
