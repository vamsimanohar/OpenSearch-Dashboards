/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  EuiAccordion,
  EuiBadge,
  EuiButtonGroup,
  EuiDatePicker,
  EuiFlexGroup,
  EuiFlexItem,
  EuiFormRow,
  EuiIcon,
  EuiSpacer,
  EuiStat,
  EuiTitle,
} from '@elastic/eui';
import moment, { Moment } from 'moment';
import { JobEstimate } from '../../common/types';

const PRESETS = ['1h', '6h', '24h', '7d', '30d', 'custom'];

interface TimeRangeConfigProps {
  preset: string;
  startDate: Moment;
  endDate: Moment;
  estimate: JobEstimate | null;
  onPresetChange: (preset: string) => void;
  onStartDateChange: (d: Moment) => void;
  onEndDateChange: (d: Moment) => void;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
}

function formatRows(n: number): string {
  if (n >= 1e9) return `~${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `~${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `~${(n / 1e3).toFixed(0)}K`;
  return `~${n}`;
}

export const TimeRangeConfig: React.FC<TimeRangeConfigProps> = ({
  preset,
  startDate,
  endDate,
  estimate,
  onPresetChange,
  onStartDateChange,
  onEndDateChange,
}) => {
  const badgeLabel = preset === 'custom' ? 'Custom' : `Last ${preset}`;

  const buttonContent = (
    <EuiFlexGroup gutterSize="s" alignItems="center" responsive={false}>
      <EuiFlexItem grow={false}>
        <EuiIcon type="clock" />
      </EuiFlexItem>
      <EuiFlexItem>
        <EuiTitle size="xs">
          <span>② Time Range</span>
        </EuiTitle>
      </EuiFlexItem>
      <EuiFlexItem grow={false}>
        <EuiBadge color="primary">{badgeLabel}</EuiBadge>
      </EuiFlexItem>
      {estimate && (
        <EuiFlexItem grow={false}>
          <EuiBadge color="hollow">
            {formatRows(estimate.estimatedRowCount)} rows &nbsp;·&nbsp;{' '}
            {formatBytes(estimate.estimatedSizeBytes)}
          </EuiBadge>
        </EuiFlexItem>
      )}
    </EuiFlexGroup>
  );

  return (
    <EuiAccordion id="time-range" buttonContent={buttonContent} initialIsOpen paddingSize="m">
      <EuiButtonGroup
        legend="Time range preset"
        type="single"
        buttonSize="m"
        options={PRESETS.map((p) => ({
          id: p,
          label: p === 'custom' ? 'Custom ↗' : `Last ${p}`,
        }))}
        idSelected={preset}
        onChange={(id) => onPresetChange(id)}
      />

      {preset === 'custom' && (
        <>
          <EuiSpacer size="m" />
          <EuiFlexGroup>
            <EuiFlexItem>
              <EuiFormRow label="Start Date / Time (UTC)">
                <EuiDatePicker
                  showTimeSelect
                  selected={startDate}
                  onChange={(d) => d && onStartDateChange(d)}
                  dateFormat="YYYY-MM-DD HH:mm"
                  timeFormat="HH:mm"
                />
              </EuiFormRow>
            </EuiFlexItem>
            <EuiFlexItem>
              <EuiFormRow label="End Date / Time (UTC)">
                <EuiDatePicker
                  showTimeSelect
                  selected={endDate}
                  onChange={(d) => d && onEndDateChange(d)}
                  dateFormat="YYYY-MM-DD HH:mm"
                  timeFormat="HH:mm"
                  minDate={startDate}
                />
              </EuiFormRow>
            </EuiFlexItem>
          </EuiFlexGroup>
        </>
      )}

      <EuiSpacer size="l" />

      <EuiFlexGroup>
        <EuiFlexItem>
          <EuiStat
            title={estimate ? formatRows(estimate.estimatedRowCount) : '—'}
            description="Estimated Rows"
            titleColor="primary"
            textAlign="center"
          />
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiStat
            title={estimate ? formatBytes(estimate.estimatedSizeBytes) : '—'}
            description="Raw Input Size"
            titleColor="accent"
            textAlign="center"
          />
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiStat
            title={estimate ? estimate.estimatedFileCount.toLocaleString() : '—'}
            description="Parquet Files"
            titleColor="success"
            textAlign="center"
          />
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiStat
            title={estimate ? `$${estimate.estimatedCostUsd.toFixed(2)}` : '—'}
            description="Est. Cost"
            titleColor="warning"
            textAlign="center"
          />
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiAccordion>
  );
};
