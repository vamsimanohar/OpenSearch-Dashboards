/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  EuiAccordion,
  EuiBadge,
  EuiButtonGroup,
  EuiCheckbox,
  EuiFieldSearch,
  EuiFlexGroup,
  EuiFlexItem,
  EuiIcon,
  EuiSpacer,
  EuiTitle,
} from '@elastic/eui';
import { ColumnSchema } from '../../common/types';

const TYPE_COLOR: Record<string, string> = {
  string: 'primary',
  long: 'hollow',
  integer: 'hollow',
  double: 'accent',
  boolean: 'success',
  timestamp: 'warning',
  date: 'warning',
};

interface ColumnSelectorProps {
  columns: ColumnSchema[];
  selectedColumns: Set<string>;
  onSelectionChange: (selected: Set<string>) => void;
}

export const ColumnSelector: React.FC<ColumnSelectorProps> = ({
  columns,
  selectedColumns,
  onSelectionChange,
}) => {
  const [search, setSearch] = useState('');

  const toggle = (name: string) => {
    const next = new Set(selectedColumns);
    if (next.has(name)) {
      next.delete(name);
    } else {
      next.add(name);
    }
    onSelectionChange(next);
  };

  const selectAll = () => onSelectionChange(new Set(columns.map((c) => c.name)));
  const selectNone = () => onSelectionChange(new Set());
  const selectPartitions = () =>
    onSelectionChange(new Set(columns.filter((c) => c.isPartition).map((c) => c.name)));

  const filtered = columns.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()));

  const buttonContent = (
    <EuiFlexGroup gutterSize="s" alignItems="center" responsive={false}>
      <EuiFlexItem grow={false}>
        <EuiIcon type="tableDensityNormal" />
      </EuiFlexItem>
      <EuiFlexItem>
        <EuiTitle size="xs">
          <span>③ Columns</span>
        </EuiTitle>
      </EuiFlexItem>
      <EuiFlexItem grow={false}>
        <EuiBadge color="primary">
          {selectedColumns.size} / {columns.length}
        </EuiBadge>
      </EuiFlexItem>
    </EuiFlexGroup>
  );

  return (
    <EuiAccordion id="column-selector" buttonContent={buttonContent} initialIsOpen paddingSize="m">
      <EuiFlexGroup gutterSize="s" alignItems="center">
        <EuiFlexItem>
          <EuiFieldSearch
            placeholder="Search columns..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            compressed
          />
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButtonGroup
            legend="Column shortcuts"
            type="single"
            buttonSize="s"
            options={[
              { id: 'all', label: 'All' },
              { id: 'none', label: 'None' },
              { id: 'part', label: 'Keys' },
            ]}
            idSelected=""
            onChange={(id) => {
              if (id === 'all') selectAll();
              if (id === 'none') selectNone();
              if (id === 'part') selectPartitions();
            }}
          />
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiSpacer size="s" />

      <div className="logRehydrationApp__colList">
        {filtered.map((col) => {
          const isSelected = selectedColumns.has(col.name);
          const cls = [
            'logRehydrationApp__colRow',
            col.isPartition ? 'logRehydrationApp__colRow--partition' : '',
            !isSelected ? 'logRehydrationApp__colRow--unselected' : '',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <div
              key={col.name}
              className={cls}
              role="checkbox"
              aria-checked={isSelected}
              tabIndex={0}
              onClick={() => toggle(col.name)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ' ? toggle(col.name) : undefined)}
            >
              <EuiCheckbox
                id={`col-${col.name}`}
                checked={isSelected}
                onChange={() => toggle(col.name)}
                label=""
                compressed
              />
              <span className="logRehydrationApp__colName">{col.name}</span>
              <span className="logRehydrationApp__colDesc">{col.description}</span>
              <EuiBadge color={TYPE_COLOR[col.type] || 'default'}>{col.type}</EuiBadge>
              {col.isPartition && <EuiBadge color="warning">key</EuiBadge>}
            </div>
          );
        })}
      </div>
    </EuiAccordion>
  );
};
