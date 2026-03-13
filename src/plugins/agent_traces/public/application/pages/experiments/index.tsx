/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Route, Switch, useRouteMatch } from 'react-router-dom';
import { EuiPage, EuiPageBody, EuiErrorBoundary } from '@elastic/eui';
import { ExperimentsList } from './experiments_list';
import { ExperimentDetail } from './experiment_detail';
import { ExperimentComparison } from './experiment_comparison';

export const ExperimentsPage: React.FC = () => {
  const { path } = useRouteMatch();

  return (
    <EuiErrorBoundary>
      <EuiPage paddingSize="l" grow style={{ minHeight: '100vh' }}>
        <EuiPageBody restrictWidth={1200}>
          <Switch>
            <Route path={`${path}compare`} exact>
              <ExperimentComparison />
            </Route>
            <Route path={`${path}detail/:runId`} exact>
              <ExperimentDetail />
            </Route>
            <Route path={path}>
              <ExperimentsList />
            </Route>
          </Switch>
        </EuiPageBody>
      </EuiPage>
    </EuiErrorBoundary>
  );
};
