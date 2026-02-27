/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  EuiAccordion,
  EuiFieldText,
  EuiFlexGroup,
  EuiFlexItem,
  EuiFormRow,
  EuiHorizontalRule,
  EuiIcon,
  EuiPanel,
  EuiRange,
  EuiSelect,
  EuiSpacer,
  EuiTitle,
} from '@elastic/eui';

interface TargetConfigProps {
  endpoint: string;
  indexName: string;
  indexTemplate: string;
  documentIdField: string;
  writeMode: 'upsert' | 'create' | 'overwrite';
  errorHandling: 'skip' | 'fail' | 'dlq';
  batchSize: number;
  parallelism: number;
  onEndpointChange: (v: string) => void;
  onIndexNameChange: (v: string) => void;
  onIndexTemplateChange: (v: string) => void;
  onDocIdFieldChange: (v: string) => void;
  onWriteModeChange: (v: 'upsert' | 'create' | 'overwrite') => void;
  onErrorHandlingChange: (v: 'skip' | 'fail' | 'dlq') => void;
  onBatchSizeChange: (v: number) => void;
  onParallelismChange: (v: number) => void;
}

export const TargetConfig: React.FC<TargetConfigProps> = ({
  endpoint,
  indexName,
  indexTemplate,
  documentIdField,
  writeMode,
  errorHandling,
  batchSize,
  parallelism,
  onEndpointChange,
  onIndexNameChange,
  onIndexTemplateChange,
  onDocIdFieldChange,
  onWriteModeChange,
  onErrorHandlingChange,
  onBatchSizeChange,
  onParallelismChange,
}) => {
  const buttonContent = (
    <EuiFlexGroup gutterSize="s" alignItems="center" responsive={false}>
      <EuiFlexItem grow={false}>
        <EuiIcon type="logoOpenSearch" />
      </EuiFlexItem>
      <EuiFlexItem>
        <EuiTitle size="xs">
          <span>⑤ Target — OpenSearch</span>
        </EuiTitle>
      </EuiFlexItem>
    </EuiFlexGroup>
  );

  return (
    <EuiAccordion id="target-config" buttonContent={buttonContent} initialIsOpen paddingSize="l">
      <EuiPanel color="subdued" paddingSize="l" hasBorder>
        <EuiFormRow label="OpenSearch Endpoint">
          <EuiFieldText
            value={endpoint}
            onChange={(e) => onEndpointChange(e.target.value)}
            placeholder="https://search-cluster.us-east-1.es.amazonaws.com"
            prepend="HTTPS"
          />
        </EuiFormRow>

        <EuiSpacer size="m" />

        <EuiFlexGroup>
          <EuiFlexItem>
            <EuiFormRow label="Index Name" helpText="Pattern: logs-rehydrated-{date}">
              <EuiFieldText value={indexName} onChange={(e) => onIndexNameChange(e.target.value)} />
            </EuiFormRow>
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiFormRow label="Index Template">
              <EuiSelect
                options={[
                  { value: 'auto', text: 'auto-detect' },
                  { value: 'logs-v2', text: 'logs-default-v2' },
                  { value: 'access-v2', text: 'access-logs-v2' },
                  { value: 'custom', text: 'custom...' },
                ]}
                value={indexTemplate}
                onChange={(e) => onIndexTemplateChange(e.target.value)}
              />
            </EuiFormRow>
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiFormRow label="Document ID Field">
              <EuiSelect
                options={[
                  { value: '_auto', text: '_auto (uuid)' },
                  { value: 'request_id', text: 'request_id' },
                  { value: 'trace_id', text: 'trace_id' },
                  { value: 'event_id', text: 'event_id' },
                ]}
                value={documentIdField}
                onChange={(e) => onDocIdFieldChange(e.target.value)}
              />
            </EuiFormRow>
          </EuiFlexItem>
        </EuiFlexGroup>

        <EuiSpacer size="m" />

        <EuiFlexGroup>
          <EuiFlexItem>
            <EuiFormRow label="Write Mode">
              <EuiSelect
                options={[
                  { value: 'upsert', text: 'upsert' },
                  { value: 'create', text: 'create (fail on dup)' },
                  { value: 'overwrite', text: 'overwrite index' },
                ]}
                value={writeMode}
                onChange={(e) =>
                  onWriteModeChange(e.target.value as 'upsert' | 'create' | 'overwrite')
                }
              />
            </EuiFormRow>
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiFormRow label="Error Handling">
              <EuiSelect
                options={[
                  { value: 'skip', text: 'skip + log' },
                  { value: 'fail', text: 'fail fast' },
                  { value: 'dlq', text: 'dead-letter queue' },
                ]}
                value={errorHandling}
                onChange={(e) => onErrorHandlingChange(e.target.value as 'skip' | 'fail' | 'dlq')}
              />
            </EuiFormRow>
          </EuiFlexItem>
        </EuiFlexGroup>

        <EuiSpacer size="m" />
        <EuiHorizontalRule />
        <EuiSpacer size="m" />

        <EuiFormRow label={`Batch Size — ${batchSize.toLocaleString()} docs / request`}>
          <EuiRange
            min={100}
            max={5000}
            step={100}
            value={batchSize}
            onChange={(e) => onBatchSizeChange(parseInt((e.target as HTMLInputElement).value, 10))}
            showLabels
            showValue
          />
        </EuiFormRow>

        <EuiSpacer size="m" />

        <EuiFormRow label={`Parallelism — ${parallelism} concurrent workers`}>
          <EuiRange
            min={1}
            max={32}
            step={1}
            value={parallelism}
            onChange={(e) =>
              onParallelismChange(parseInt((e.target as HTMLInputElement).value, 10))
            }
            showLabels
            showValue
          />
        </EuiFormRow>
      </EuiPanel>
    </EuiAccordion>
  );
};
