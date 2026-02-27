/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import './index.scss';

import { PluginInitializerContext } from '../../../core/public';
import { LogRehydrationPlugin } from './plugin';

export function plugin(_initializerContext: PluginInitializerContext) {
  return new LogRehydrationPlugin();
}

export { LogRehydrationPluginSetup, LogRehydrationPluginStart } from './types';
