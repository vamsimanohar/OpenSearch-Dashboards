/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  EuiAccordion,
  EuiCallOut,
  EuiFlexGroup,
  EuiFlexItem,
  EuiFormRow,
  EuiIcon,
  EuiSelect,
  EuiSpacer,
  EuiText,
  EuiTitle,
} from '@elastic/eui';
import { GlueCatalog, GlueDatabase, GlueTable, TableSchema } from '../../common/types';
import { LogRehydrationApi } from '../lib/api';

interface SourceConfigProps {
  api: LogRehydrationApi;
  catalogId: string;
  databaseName: string;
  tableName: string;
  snapshotMode: 'latest' | 'by-id' | 'by-timestamp';
  snapshotRef: string;
  schema: TableSchema | null;
  onCatalogChange: (id: string) => void;
  onDatabaseChange: (name: string) => void;
  onTableChange: (name: string, schema: TableSchema) => void;
  onSnapshotModeChange: (mode: 'latest' | 'by-id' | 'by-timestamp') => void;
  onSnapshotRefChange: (ref: string) => void;
}

export const SourceConfig: React.FC<SourceConfigProps> = ({
  api,
  catalogId,
  databaseName,
  tableName,
  schema,
  onCatalogChange,
  onDatabaseChange,
  onTableChange,
}) => {
  const [catalogs, setCatalogs] = useState<GlueCatalog[]>([]);
  const [databases, setDatabases] = useState<GlueDatabase[]>([]);
  const [tables, setTables] = useState<GlueTable[]>([]);

  useEffect(() => {
    api
      .listCatalogs()
      .then(setCatalogs)
      .catch(() => {});
  }, [api]);

  useEffect(() => {
    if (catalogId)
      api
        .listDatabases(catalogId)
        .then(setDatabases)
        .catch(() => {});
  }, [api, catalogId]);

  useEffect(() => {
    if (databaseName)
      api
        .listTables(databaseName)
        .then(setTables)
        .catch(() => {});
  }, [api, databaseName]);

  const buttonContent = (
    <EuiFlexGroup gutterSize="s" alignItems="center" responsive={false}>
      <EuiFlexItem grow={false}>
        <EuiIcon type="database" />
      </EuiFlexItem>
      <EuiFlexItem>
        <EuiTitle size="xs">
          <span>① S3 Data Source</span>
        </EuiTitle>
      </EuiFlexItem>
      {schema && (
        <EuiFlexItem grow={false}>
          <EuiText size="xs" color="subdued">
            <span>
              {tableName} &nbsp;·&nbsp; {schema.columns.length} cols
            </span>
          </EuiText>
        </EuiFlexItem>
      )}
    </EuiFlexGroup>
  );

  return (
    <EuiAccordion id="source-config" buttonContent={buttonContent} initialIsOpen paddingSize="m">
      <EuiFlexGroup gutterSize="m" alignItems="flexEnd">
        <EuiFlexItem>
          <EuiFormRow label="Catalog" display="rowCompressed">
            <EuiSelect
              compressed
              options={catalogs.map((c) => ({ value: c.id, text: c.name }))}
              value={catalogId}
              onChange={(e) => onCatalogChange(e.target.value)}
            />
          </EuiFormRow>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiFormRow label="Database" display="rowCompressed">
            <EuiSelect
              compressed
              options={databases.map((d) => ({ value: d.name, text: d.name }))}
              value={databaseName}
              onChange={(e) => onDatabaseChange(e.target.value)}
            />
          </EuiFormRow>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiFormRow label="Table" display="rowCompressed">
            <EuiSelect
              compressed
              options={tables.map((t) => ({ value: t.name, text: t.name }))}
              value={tableName}
              onChange={async (e) => {
                const name = e.target.value;
                try {
                  const tSchema = await api.getTableSchema(name);
                  onTableChange(name, tSchema);
                } catch {
                  // ignore
                }
              }}
            />
          </EuiFormRow>
        </EuiFlexItem>
      </EuiFlexGroup>

      {schema && (
        <>
          <EuiSpacer size="s" />
          <EuiCallOut
            title={`${schema.columns.length} columns · Iceberg v${schema.icebergVersion} · Parquet · zstd · snapshot ${schema.snapshotId}`}
            iconType="iInCircle"
            size="s"
            color="primary"
          />
        </>
      )}
    </EuiAccordion>
  );
};
