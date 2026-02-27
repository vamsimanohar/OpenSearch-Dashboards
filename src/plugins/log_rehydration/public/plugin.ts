/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AppMountParameters,
  CoreSetup,
  CoreStart,
  DEFAULT_APP_CATEGORIES,
  DEFAULT_NAV_GROUPS,
  Plugin,
  WorkspaceAvailability,
} from '../../../core/public';
import {
  LogRehydrationPluginSetup,
  LogRehydrationPluginSetupDeps,
  LogRehydrationPluginStart,
  LogRehydrationPluginStartDeps,
} from './types';
import { PLUGIN_ID, PLUGIN_NAME_AS_TITLE, PLUGIN_DESCRIPTION } from '../common';

export class LogRehydrationPlugin
  implements Plugin<LogRehydrationPluginSetup, LogRehydrationPluginStart> {
  public setup(
    core: CoreSetup<LogRehydrationPluginStartDeps>,
    _deps: LogRehydrationPluginSetupDeps
  ): LogRehydrationPluginSetup {
    core.application.register({
      id: PLUGIN_ID,
      title: PLUGIN_NAME_AS_TITLE,
      description: PLUGIN_DESCRIPTION,
      workspaceAvailability: WorkspaceAvailability.outsideWorkspace,
      async mount(params: AppMountParameters) {
        const { renderApp } = await import('./application');
        const [coreStart, depsStart] = await core.getStartServices();
        return renderApp(coreStart, depsStart as LogRehydrationPluginStartDeps, params);
      },
    });

    core.chrome.navGroup.addNavLinksToGroup(DEFAULT_NAV_GROUPS.dataAdministration, [
      {
        id: PLUGIN_ID,
        category: DEFAULT_APP_CATEGORIES.manageData,
        order: 460,
      },
    ]);

    return {};
  }

  public start(_: CoreStart): LogRehydrationPluginStart {
    return {};
  }

  public stop() {}
}
