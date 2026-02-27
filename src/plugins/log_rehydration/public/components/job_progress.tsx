/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import {
  EuiFlexGroup,
  EuiFlexItem,
  EuiHealth,
  EuiPanel,
  EuiProgress,
  EuiSpacer,
  EuiText,
} from '@elastic/eui';
import { JobStatusResponse } from '../../common/types';

interface JobProgressProps {
  status: JobStatusResponse;
}

export const JobProgress: React.FC<JobProgressProps> = ({ status }) => {
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [status.logLines]);

  const phaseColor = (s: string) => {
    if (s === 'done') return 'success';
    if (s === 'running') return 'primary';
    if (s === 'failed') return 'danger';
    return 'subdued';
  };

  return (
    <>
      <EuiFlexGroup alignItems="center" gutterSize="s">
        <EuiFlexItem>
          <EuiText size="s" color="subdued">
            <p>{status.currentPhase}</p>
          </EuiText>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiText size="s">
            <strong>{status.progressPct}%</strong>
          </EuiText>
        </EuiFlexItem>
        {status.indexedDocs !== undefined && (
          <EuiFlexItem grow={false}>
            <EuiText size="s" color="subdued">
              <span>{status.indexedDocs.toLocaleString()} docs indexed</span>
            </EuiText>
          </EuiFlexItem>
        )}
      </EuiFlexGroup>

      <EuiSpacer size="xs" />

      <EuiProgress
        value={status.progressPct}
        max={100}
        size="l"
        color={
          status.status === 'success'
            ? 'success'
            : status.status === 'failed'
            ? 'danger'
            : 'primary'
        }
      />

      <EuiSpacer size="m" />

      <EuiFlexGroup gutterSize="s">
        {status.phases.map((phase) => (
          <EuiFlexItem key={phase.name}>
            <EuiPanel paddingSize="s" hasBorder>
              <EuiHealth color={phaseColor(phase.status)}>{phase.name}</EuiHealth>
            </EuiPanel>
          </EuiFlexItem>
        ))}
      </EuiFlexGroup>

      <EuiSpacer size="m" />

      <EuiPanel paddingSize="s" hasBorder>
        <EuiText size="xs" color="subdued" style={{ marginBottom: 4 }}>
          <strong>Live Logs</strong>
        </EuiText>
        <div ref={logRef} className="logRehydrationApp__logStream">
          {status.logLines.length === 0 ? (
            <span style={{ color: '#7a9ab8' }}>Waiting for log output...</span>
          ) : (
            status.logLines.map((line, i) => (
              <div
                key={i}
                className={`logRehydrationApp__logLine logRehydrationApp__logLine--${line.level}`}
              >
                <span style={{ color: '#3d5a78', marginRight: 8 }}>
                  {new Date(line.timestamp).toISOString().slice(11, 19)}
                </span>
                {line.message}
              </div>
            ))
          )}
        </div>
      </EuiPanel>
    </>
  );
};
