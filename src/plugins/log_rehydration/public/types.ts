/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import { NavigationPublicPluginStart } from '../../navigation/public';

export interface LogRehydrationPluginSetupDeps {
  navigation: NavigationPublicPluginStart;
}

export interface LogRehydrationPluginStartDeps {
  navigation: NavigationPublicPluginStart;
}

// eslint-disable-next-line @typescript-eslint/no-empty-interface
export interface LogRehydrationPluginSetup {}

// eslint-disable-next-line @typescript-eslint/no-empty-interface
export interface LogRehydrationPluginStart {}
