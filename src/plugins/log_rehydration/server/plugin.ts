/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  PluginInitializerContext,
  CoreSetup,
  CoreStart,
  Plugin,
  Logger,
} from '../../../core/server';
import { LogRehydrationPluginSetup, LogRehydrationPluginStart } from './types';
import { defineRoutes } from './routes';

export class LogRehydrationPlugin
  implements Plugin<LogRehydrationPluginSetup, LogRehydrationPluginStart> {
  private readonly logger: Logger;

  constructor(initializerContext: PluginInitializerContext) {
    this.logger = initializerContext.logger.get();
  }

  public async setup(core: CoreSetup): Promise<LogRehydrationPluginSetup> {
    this.logger.debug('logRehydration: setup');
    const router = core.http.createRouter();
    defineRoutes(router);
    return {};
  }

  public start(_: CoreStart): LogRehydrationPluginStart {
    this.logger.debug('logRehydration: start');
    return {};
  }

  public stop() {}
}
