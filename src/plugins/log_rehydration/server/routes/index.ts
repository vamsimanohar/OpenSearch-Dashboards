/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import { IRouter } from '../../../../core/server';
import { registerCatalogRoutes } from './catalogs';
import { registerJobRoutes } from './jobs';

export function defineRoutes(router: IRouter) {
  registerCatalogRoutes(router);
  registerJobRoutes(router);
}
