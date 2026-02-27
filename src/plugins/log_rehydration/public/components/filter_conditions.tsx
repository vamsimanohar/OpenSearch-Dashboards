/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  EuiAccordion,
  EuiBadge,
  EuiButton,
  EuiButtonIcon,
  EuiCodeBlock,
  EuiFlexGroup,
  EuiFlexItem,
  EuiFieldText,
  EuiFormRow,
  EuiIcon,
  EuiSelect,
  EuiSpacer,
  EuiTitle,
} from '@elastic/eui';
import { FilterCondition, FilterOperator, ColumnSchema } from '../../common/types';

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

interface FilterConditionsProps {
  columns: ColumnSchema[];
  filters: FilterCondition[];
  tableName: string;
  onChange: (filters: FilterCondition[]) => void;
}

export const FilterConditions: React.FC<FilterConditionsProps> = ({
  columns,
  filters,
  tableName,
  onChange,
}) => {
  const addFilter = () => {
    const defaultCol = columns[0]?.name ?? 'column';
    onChange([
      ...filters,
      {
        id: `f-${Date.now()}`,
        column: defaultCol,
        operator: '=',
        value: '',
        logicConnector: 'AND',
      },
    ]);
  };

  const removeFilter = (id: string) => onChange(filters.filter((f) => f.id !== id));

  const updateFilter = (id: string, patch: Partial<FilterCondition>) =>
    onChange(filters.map((f) => (f.id === id ? { ...f, ...patch } : f)));

  const sqlPreview =
    filters.length === 0
      ? `-- No filters — all rows returned\nSELECT *\nFROM ${tableName || '<table>'}`
      : `SELECT *\nFROM ${tableName || '<table>'}\nWHERE\n` +
        filters
          .map((f, i) => {
            const logic = i === 0 ? '   ' : `${f.logicConnector} `;
            const needsValue = f.operator !== 'IS NULL' && f.operator !== 'IS NOT NULL';
            const val = needsValue
              ? isNaN(Number(f.value)) && f.value
                ? `'${f.value}'`
                : f.value || '...'
              : '';
            return `  ${logic}${f.column} ${f.operator}${val ? ' ' + val : ''}`;
          })
          .join('\n');

  const colOptions = columns.map((c) => ({ value: c.name, text: c.name }));
  const opOptions = OPERATORS.map((o) => ({ value: o, text: o }));

  const buttonContent = (
    <EuiFlexGroup gutterSize="s" alignItems="center" responsive={false}>
      <EuiFlexItem grow={false}>
        <EuiIcon type="filter" />
      </EuiFlexItem>
      <EuiFlexItem>
        <EuiTitle size="xs">
          <span>④ Filters</span>
        </EuiTitle>
      </EuiFlexItem>
      <EuiFlexItem grow={false}>
        <EuiBadge color="hollow">
          {filters.length} filter{filters.length !== 1 ? 's' : ''}
        </EuiBadge>
      </EuiFlexItem>
    </EuiFlexGroup>
  );

  return (
    <EuiAccordion
      id="filter-conditions"
      buttonContent={buttonContent}
      initialIsOpen
      paddingSize="m"
    >
      {filters.map((f, i) => (
        <EuiFlexGroup key={f.id} gutterSize="s" alignItems="center" style={{ marginBottom: 6 }}>
          {/* WHERE / AND badge — inline, same row */}
          <EuiFlexItem grow={false} style={{ minWidth: 52 }}>
            {i === 0 ? (
              <EuiBadge color="hollow">WHERE</EuiBadge>
            ) : (
              <EuiBadge
                color="primary"
                style={{ cursor: 'pointer' }}
                onClick={() =>
                  updateFilter(f.id, { logicConnector: f.logicConnector === 'AND' ? 'OR' : 'AND' })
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

          <EuiFlexItem style={{ maxWidth: 120 }}>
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

      <EuiButton size="s" iconType="plusInCircle" onClick={addFilter}>
        Add Filter
      </EuiButton>

      <EuiSpacer size="m" />

      <EuiFormRow label="SQL Preview">
        <EuiCodeBlock language="sql" fontSize="s" paddingSize="s" isCopyable>
          {sqlPreview}
        </EuiCodeBlock>
      </EuiFormRow>
    </EuiAccordion>
  );
};
