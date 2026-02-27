/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import moment, { Moment } from 'moment';
import {
  EuiBadge,
  EuiButton,
  EuiButtonEmpty,
  EuiButtonGroup,
  EuiButtonIcon,
  EuiFieldNumber,
  EuiFieldSearch,
  EuiFieldText,
  EuiFlexGroup,
  EuiFlexItem,
  EuiFormRow,
  EuiHorizontalRule,
  EuiPanel,
  EuiPopover,
  EuiRadioGroup,
  EuiSelect,
  EuiSpacer,
  EuiStat,
  EuiText,
  EuiTitle,
} from '@elastic/eui';
import { LogRehydrationApi } from '../lib/api';
import {
  FilterCondition,
  FilterOperator,
  GlueCatalog,
  GlueDatabase,
  GlueTable,
  JobEstimate,
  TableSchema,
} from '../../common/types';

// ── Constants ──────────────────────────────────────────────────────────────────
const TYPE_COLOR: Record<string, string> = {
  string: 'primary',
  long: 'hollow',
  integer: 'hollow',
  double: 'accent',
  boolean: 'success',
  timestamp: 'warning',
  date: 'warning',
};

const OPERATORS: FilterOperator[] = [
  '=',
  '!=',
  '>',
  '>=',
  '<',
  '<=',
  'LIKE',
  'IN',
  'IS NULL',
  'IS NOT NULL',
];

const TIME_OPTIONS = [
  { id: '1h', label: 'Last 1 hour' },
  { id: '6h', label: 'Last 6 hours' },
  { id: '24h', label: 'Last 24 hours' },
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: 'custom', label: 'Custom range' },
];

const UNIT_OPTIONS = [
  { value: 'hours', text: 'hours' },
  { value: 'days', text: 'days' },
  { value: 'weeks', text: 'weeks' },
  { value: 'months', text: 'months' },
];

// ── Props ──────────────────────────────────────────────────────────────────────
interface CreateWizardPageProps {
  api: LogRehydrationApi;
  catalogId: string;
  databaseName: string;
  tableName: string;
  snapshotMode: 'latest' | 'by-id' | 'by-timestamp';
  snapshotRef: string;
  schema: TableSchema | null;
  preset: string;
  startDate: Moment;
  endDate: Moment;
  estimate: JobEstimate | null;
  selectedCols: Set<string>;
  filters: FilterCondition[];
  endpoint: string;
  indexName: string;
  indexTemplate: string;
  docIdField: string;
  writeMode: 'upsert' | 'create' | 'overwrite';
  errorHandling: 'skip' | 'fail' | 'dlq';
  batchSize: number;
  parallelism: number;
  submitting: boolean;
  onCatalogChange: (v: string) => void;
  onDatabaseChange: (v: string) => void;
  onTableChange: (name: string, schema: TableSchema) => void;
  onSnapshotModeChange: (v: 'latest' | 'by-id' | 'by-timestamp') => void;
  onSnapshotRefChange: (v: string) => void;
  onPresetChange: (v: string) => void;
  onStartDateChange: (d: Moment) => void;
  onEndDateChange: (d: Moment) => void;
  onSelectedColsChange: (v: Set<string>) => void;
  onFiltersChange: (v: FilterCondition[]) => void;
  onEndpointChange: (v: string) => void;
  onIndexNameChange: (v: string) => void;
  onIndexTemplateChange: (v: string) => void;
  onDocIdFieldChange: (v: string) => void;
  onWriteModeChange: (v: 'upsert' | 'create' | 'overwrite') => void;
  onErrorHandlingChange: (v: 'skip' | 'fail' | 'dlq') => void;
  onBatchSizeChange: (v: number) => void;
  onParallelismChange: (v: number) => void;
  onCancel: () => void;
  onDryRun: () => void;
  onSubmit: () => void;
}

// ── Component ──────────────────────────────────────────────────────────────────
export const CreateWizardPage: React.FC<CreateWizardPageProps> = (props) => {
  // Datasource / DB / table options
  const [catalogs, setCatalogs] = useState<GlueCatalog[]>([]);
  const [databases, setDatabases] = useState<GlueDatabase[]>([]);
  const [tables, setTables] = useState<GlueTable[]>([]);

  // Time range popover
  const [timeOpen, setTimeOpen] = useState(false);
  const [pendingPreset, setPendingPreset] = useState(props.preset);
  const [customDuration, setCustomDuration] = useState(7);
  const [customUnit, setCustomUnit] = useState('days');

  // Columns popover
  const [colsOpen, setColsOpen] = useState(false);
  const [colSearch, setColSearch] = useState('');

  useEffect(() => {
    props.api
      .listCatalogs()
      .then(setCatalogs)
      .catch(() => {});
  }, [props.api]);

  useEffect(() => {
    props.api
      .listDatabases(props.catalogId)
      .then(setDatabases)
      .catch(() => {});
  }, [props.api, props.catalogId]);

  useEffect(() => {
    if (props.databaseName) {
      props.api
        .listTables(props.databaseName)
        .then(setTables)
        .catch(() => {});
    }
  }, [props.api, props.databaseName]);

  // ── Helpers ──────────────────────────────────────────────────────────────────
  const fmtRows = (n: number) =>
    n >= 1e9
      ? `~${(n / 1e9).toFixed(1)}B`
      : n >= 1e6
      ? `~${(n / 1e6).toFixed(1)}M`
      : `~${n.toLocaleString()}`;
  const fmtBytes = (b: number) =>
    b >= 1e12
      ? `${(b / 1e12).toFixed(1)} TB`
      : b >= 1e9
      ? `${(b / 1e9).toFixed(1)} GB`
      : `${(b / 1e6).toFixed(1)} MB`;
  const fmtDur = (s: number) => `~${Math.floor(s / 60)}m ${s % 60}s`;

  // ── Filter helpers ────────────────────────────────────────────────────────────
  const addFilter = () => {
    const col = props.schema?.columns[0]?.name ?? 'column';
    props.onFiltersChange([
      ...props.filters,
      { id: `f-${Date.now()}`, column: col, operator: '=', value: '', logicConnector: 'AND' },
    ]);
  };
  const removeFilter = (id: string) =>
    props.onFiltersChange(props.filters.filter((f) => f.id !== id));
  const updateFilter = (id: string, patch: Partial<FilterCondition>) =>
    props.onFiltersChange(props.filters.map((f) => (f.id === id ? { ...f, ...patch } : f)));

  // ── Time range apply ──────────────────────────────────────────────────────────
  const applyTimeRange = () => {
    if (pendingPreset === 'custom') {
      props.onStartDateChange(moment().subtract(customDuration, customUnit as any));
      props.onEndDateChange(moment());
    }
    props.onPresetChange(pendingPreset);
    setTimeOpen(false);
  };

  // ── Column toggle ─────────────────────────────────────────────────────────────
  const toggleCol = (name: string) => {
    const next = new Set(props.selectedCols);
    if (next.has(name)) {
      next.delete(name);
    } else {
      next.add(name);
    }
    props.onSelectedColsChange(next);
  };

  // ── Derived values ────────────────────────────────────────────────────────────
  const colOptions = (props.schema?.columns ?? []).map((c) => ({ value: c.name, text: c.name }));
  const opOptions = OPERATORS.map((o) => ({ value: o, text: o }));
  const filteredCols = (props.schema?.columns ?? []).filter((c) =>
    c.name.toLowerCase().includes(colSearch.toLowerCase())
  );

  const timeLabel =
    props.preset === 'custom'
      ? `Last ${customDuration} ${customUnit}`
      : TIME_OPTIONS.find((o) => o.id === props.preset)?.label ?? `Last ${props.preset}`;

  const colLabel = props.schema
    ? `${props.selectedCols.size} / ${props.schema.columns.length} cols`
    : 'Select table';

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div className="logRehydrationApp__wizardWrap">
      {/* Header */}
      <EuiFlexGroup
        alignItems="center"
        gutterSize="m"
        responsive={false}
        style={{ marginBottom: 20 }}
      >
        <EuiFlexItem grow={false}>
          <EuiButtonEmpty iconType="arrowLeft" size="s" onClick={props.onCancel} flush="left">
            Back to Jobs
          </EuiButtonEmpty>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiTitle size="m">
            <h1>New Rehydration Job</h1>
          </EuiTitle>
        </EuiFlexItem>
      </EuiFlexGroup>

      {/* ── Config card ── */}
      <EuiPanel hasBorder paddingSize="l">
        {/* Row: S3 Datasource / Database / Table / Time Range / Columns */}
        <EuiFlexGroup gutterSize="m" alignItems="flexEnd">
          {/* S3 Datasource */}
          <EuiFlexItem>
            <EuiFormRow label="S3 Datasource" display="rowCompressed">
              <EuiSelect
                compressed
                options={catalogs.map((c) => ({ value: c.id, text: c.name }))}
                value={props.catalogId}
                onChange={(e) => props.onCatalogChange(e.target.value)}
              />
            </EuiFormRow>
          </EuiFlexItem>

          {/* Database */}
          <EuiFlexItem>
            <EuiFormRow label="Database" display="rowCompressed">
              <EuiSelect
                compressed
                options={databases.map((d) => ({ value: d.name, text: d.name }))}
                value={props.databaseName}
                onChange={(e) => props.onDatabaseChange(e.target.value)}
              />
            </EuiFormRow>
          </EuiFlexItem>

          {/* Table */}
          <EuiFlexItem>
            <EuiFormRow label="Table" display="rowCompressed">
              <EuiSelect
                compressed
                options={tables.map((t) => ({ value: t.name, text: t.name }))}
                value={props.tableName}
                onChange={async (e) => {
                  try {
                    const s = await props.api.getTableSchema(e.target.value);
                    props.onTableChange(e.target.value, s);
                  } catch {
                    // ignore
                  }
                }}
              />
            </EuiFormRow>
          </EuiFlexItem>

          {/* Time Range */}
          <EuiFlexItem>
            <EuiFormRow label="Time Range" display="rowCompressed">
              <EuiPopover
                button={
                  <EuiButton
                    size="s"
                    iconType="calendar"
                    iconSide="left"
                    onClick={() => {
                      setPendingPreset(props.preset);
                      setTimeOpen(!timeOpen);
                    }}
                  >
                    {timeLabel}
                  </EuiButton>
                }
                isOpen={timeOpen}
                closePopover={() => setTimeOpen(false)}
                panelPaddingSize="m"
                anchorPosition="downLeft"
              >
                <div style={{ width: 230 }}>
                  <EuiRadioGroup
                    options={TIME_OPTIONS}
                    idSelected={pendingPreset}
                    onChange={setPendingPreset}
                    compressed
                  />
                  {pendingPreset === 'custom' && (
                    <>
                      <EuiSpacer size="s" />
                      <EuiFlexGroup gutterSize="s" alignItems="center">
                        <EuiFlexItem>
                          <EuiFieldNumber
                            compressed
                            value={customDuration}
                            min={1}
                            onChange={(e) => setCustomDuration(parseInt(e.target.value, 10) || 1)}
                          />
                        </EuiFlexItem>
                        <EuiFlexItem>
                          <EuiSelect
                            compressed
                            options={UNIT_OPTIONS}
                            value={customUnit}
                            onChange={(e) => setCustomUnit(e.target.value)}
                          />
                        </EuiFlexItem>
                      </EuiFlexGroup>
                    </>
                  )}
                  <EuiHorizontalRule margin="s" />
                  <EuiFlexGroup justifyContent="flexEnd" gutterSize="s" responsive={false}>
                    <EuiFlexItem grow={false}>
                      <EuiButtonEmpty size="s" onClick={() => setTimeOpen(false)}>
                        Cancel
                      </EuiButtonEmpty>
                    </EuiFlexItem>
                    <EuiFlexItem grow={false}>
                      <EuiButton size="s" fill onClick={applyTimeRange}>
                        Apply
                      </EuiButton>
                    </EuiFlexItem>
                  </EuiFlexGroup>
                </div>
              </EuiPopover>
            </EuiFormRow>
          </EuiFlexItem>

          {/* Columns */}
          <EuiFlexItem>
            <EuiFormRow label="Columns" display="rowCompressed">
              <EuiPopover
                button={
                  <EuiButton
                    size="s"
                    iconType="tableDensityNormal"
                    iconSide="left"
                    isDisabled={!props.schema}
                    onClick={() => setColsOpen(!colsOpen)}
                  >
                    {colLabel}
                  </EuiButton>
                }
                isOpen={colsOpen}
                closePopover={() => setColsOpen(false)}
                panelPaddingSize="m"
                panelClassName="logRehydrationApp"
                anchorPosition="downRight"
              >
                <div style={{ width: 380 }}>
                  <EuiFlexGroup gutterSize="s" alignItems="center" responsive={false}>
                    <EuiFlexItem>
                      <EuiFieldSearch
                        compressed
                        placeholder="Search columns..."
                        value={colSearch}
                        onChange={(e) => setColSearch(e.target.value)}
                      />
                    </EuiFlexItem>
                    <EuiFlexItem grow={false}>
                      <EuiButtonGroup
                        legend="Quick select"
                        type="single"
                        buttonSize="s"
                        options={[
                          { id: 'all', label: 'All' },
                          { id: 'none', label: 'None' },
                          { id: 'keys', label: 'Keys' },
                        ]}
                        idSelected=""
                        onChange={(id) => {
                          const cols = props.schema?.columns ?? [];
                          if (id === 'all')
                            props.onSelectedColsChange(new Set(cols.map((c) => c.name)));
                          if (id === 'none') props.onSelectedColsChange(new Set());
                          if (id === 'keys')
                            props.onSelectedColsChange(
                              new Set(cols.filter((c) => c.isPartition).map((c) => c.name))
                            );
                        }}
                      />
                    </EuiFlexItem>
                  </EuiFlexGroup>
                  <EuiSpacer size="s" />
                  <div className="logRehydrationApp__colList">
                    {filteredCols.map((col) => {
                      const isSel = props.selectedCols.has(col.name);
                      return (
                        <div
                          key={col.name}
                          className={[
                            'logRehydrationApp__colRow',
                            col.isPartition ? 'logRehydrationApp__colRow--partition' : '',
                            !isSel ? 'logRehydrationApp__colRow--unselected' : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                          role="checkbox"
                          aria-checked={isSel}
                          tabIndex={0}
                          onClick={() => toggleCol(col.name)}
                          onKeyDown={(e) =>
                            e.key === 'Enter' || e.key === ' ' ? toggleCol(col.name) : undefined
                          }
                        >
                          <input
                            type="checkbox"
                            checked={isSel}
                            onChange={() => toggleCol(col.name)}
                            style={{ cursor: 'pointer', flexShrink: 0 }}
                          />
                          <span className="logRehydrationApp__colName">{col.name}</span>
                          <span className="logRehydrationApp__colDesc">{col.description}</span>
                          <EuiBadge color={TYPE_COLOR[col.type] || 'default'}>{col.type}</EuiBadge>
                          {col.isPartition && <EuiBadge color="warning">key</EuiBadge>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </EuiPopover>
            </EuiFormRow>
          </EuiFlexItem>
        </EuiFlexGroup>

        {/* Schema info */}
        {props.schema && (
          <>
            <EuiSpacer size="xs" />
            <EuiText size="xs" color="subdued">
              <span>
                {props.tableName} &nbsp;·&nbsp; {props.schema.columns.length} columns &nbsp;·&nbsp;
                Iceberg v{props.schema.icebergVersion} &nbsp;·&nbsp; Parquet &nbsp;·&nbsp; snapshot{' '}
                {props.schema.snapshotId}
              </span>
            </EuiText>
          </>
        )}

        <EuiHorizontalRule margin="m" />

        {/* Filters */}
        {props.filters.map((f, i) => (
          <EuiFlexGroup key={f.id} gutterSize="s" alignItems="center" style={{ marginBottom: 6 }}>
            <EuiFlexItem grow={false} style={{ minWidth: 56 }}>
              {i === 0 ? (
                <EuiBadge color="hollow">WHERE</EuiBadge>
              ) : (
                <EuiBadge
                  color="primary"
                  style={{ cursor: 'pointer' }}
                  onClick={() =>
                    updateFilter(f.id, {
                      logicConnector: f.logicConnector === 'AND' ? 'OR' : 'AND',
                    })
                  }
                  title="Click to toggle AND / OR"
                >
                  {f.logicConnector}
                </EuiBadge>
              )}
            </EuiFlexItem>
            <EuiFlexItem style={{ maxWidth: 180 }}>
              <EuiSelect
                compressed
                options={colOptions}
                value={f.column}
                onChange={(e) => updateFilter(f.id, { column: e.target.value })}
              />
            </EuiFlexItem>
            <EuiFlexItem style={{ maxWidth: 110 }}>
              <EuiSelect
                compressed
                options={opOptions}
                value={f.operator}
                onChange={(e) => updateFilter(f.id, { operator: e.target.value as FilterOperator })}
              />
            </EuiFlexItem>
            {f.operator !== 'IS NULL' && f.operator !== 'IS NOT NULL' && (
              <EuiFlexItem>
                <EuiFieldText
                  compressed
                  placeholder="value..."
                  value={f.value}
                  onChange={(e) => updateFilter(f.id, { value: e.target.value })}
                />
              </EuiFlexItem>
            )}
            <EuiFlexItem grow={false}>
              <EuiButtonIcon
                iconType="trash"
                color="danger"
                aria-label="Remove filter"
                size="s"
                onClick={() => removeFilter(f.id)}
              />
            </EuiFlexItem>
          </EuiFlexGroup>
        ))}

        <EuiButtonEmpty size="s" iconType="plusInCircle" flush="left" onClick={addFilter}>
          Add Filter
        </EuiButtonEmpty>

        {/* Estimate — shown after selection */}
        {props.estimate && (
          <>
            <EuiHorizontalRule margin="m" />
            <EuiFlexGroup gutterSize="l">
              <EuiFlexItem>
                <EuiStat
                  title={fmtRows(props.estimate.estimatedRowCount)}
                  description="Rows"
                  titleColor="primary"
                  textAlign="center"
                />
              </EuiFlexItem>
              <EuiFlexItem>
                <EuiStat
                  title={fmtBytes(props.estimate.estimatedSizeBytes)}
                  description="Input Size"
                  titleColor="accent"
                  textAlign="center"
                />
              </EuiFlexItem>
              <EuiFlexItem>
                <EuiStat
                  title={fmtDur(props.estimate.estimatedDurationSeconds)}
                  description="Duration"
                  titleColor="warning"
                  textAlign="center"
                />
              </EuiFlexItem>
              <EuiFlexItem>
                <EuiStat
                  title={`$${props.estimate.estimatedCostUsd.toFixed(2)}`}
                  description="Est. Cost"
                  titleColor="danger"
                  textAlign="center"
                />
              </EuiFlexItem>
            </EuiFlexGroup>
          </>
        )}
      </EuiPanel>

      <EuiSpacer size="m" />

      {/* ── Output + Actions card ── */}
      <EuiPanel hasBorder paddingSize="m">
        <EuiFlexGroup gutterSize="m" alignItems="flexEnd" wrap={false}>
          <EuiFlexItem grow={3}>
            <EuiFormRow label="Index Name" display="rowCompressed">
              <EuiFieldText
                compressed
                value={props.indexName}
                onChange={(e) => props.onIndexNameChange(e.target.value)}
              />
            </EuiFormRow>
          </EuiFlexItem>

          <EuiFlexItem grow={false}>
            <EuiFormRow label="Write Mode" display="rowCompressed">
              <EuiSelect
                compressed
                value={props.writeMode}
                options={[
                  { value: 'upsert', text: 'Upsert' },
                  { value: 'create', text: 'Create' },
                  { value: 'overwrite', text: 'Overwrite' },
                ]}
                onChange={(e) => props.onWriteModeChange(e.target.value as any)}
              />
            </EuiFormRow>
          </EuiFlexItem>

          <EuiFlexItem grow={false}>
            <EuiFormRow label="On Error" display="rowCompressed">
              <EuiSelect
                compressed
                value={props.errorHandling}
                options={[
                  { value: 'skip', text: 'Skip + log' },
                  { value: 'fail', text: 'Fail fast' },
                  { value: 'dlq', text: 'DLQ' },
                ]}
                onChange={(e) => props.onErrorHandlingChange(e.target.value as any)}
              />
            </EuiFormRow>
          </EuiFlexItem>

          {/* Actions inline */}
          <EuiFlexItem grow={false}>
            <EuiFlexGroup gutterSize="s" responsive={false} style={{ paddingBottom: 2 }}>
              <EuiFlexItem grow={false}>
                <EuiButtonEmpty size="s" onClick={props.onCancel}>
                  Cancel
                </EuiButtonEmpty>
              </EuiFlexItem>
              <EuiFlexItem grow={false}>
                <EuiButton
                  size="s"
                  iconType="eye"
                  isDisabled={props.submitting}
                  onClick={props.onDryRun}
                >
                  Dry Run
                </EuiButton>
              </EuiFlexItem>
              <EuiFlexItem grow={false}>
                <EuiButton
                  fill
                  size="s"
                  color="primary"
                  iconType="play"
                  isLoading={props.submitting}
                  isDisabled={props.submitting}
                  onClick={props.onSubmit}
                >
                  Start
                </EuiButton>
              </EuiFlexItem>
            </EuiFlexGroup>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiPanel>
    </div>
  );
};
