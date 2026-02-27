/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import { PluginInitializerContext } from '../../../core/server';
import { LogRehydrationPlugin } from './plugin';

export function plugin(initializerContext: PluginInitializerContext) {
  return new LogRehydrationPlugin(initializerContext);
}

export { LogRehydrationPluginSetup, LogRehydrationPluginStart } from './types';
