/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import ReactDOM from 'react-dom';
import { AppMountParameters, CoreStart } from '../../../core/public';
import { LogRehydrationPluginStartDeps } from './types';
import { LogRehydrationApp } from './components/app';
import { LogRehydrationApi } from './lib/api';

export const renderApp = (
  core: CoreStart,
  _deps: LogRehydrationPluginStartDeps,
  { appBasePath, element }: AppMountParameters
) => {
  const api = new LogRehydrationApi(core.http);

  ReactDOM.render(
    <LogRehydrationApp basename={appBasePath} notifications={core.notifications} api={api} />,
    element
  );

  return () => ReactDOM.unmountComponentAtNode(element);
};
