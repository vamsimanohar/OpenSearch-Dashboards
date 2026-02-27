/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import { schema } from '@osd/config-schema';
import { IRouter } from '../../../../core/server';
import { API_BASE } from '../../common/constants';
import {
  MOCK_CATALOGS,
  MOCK_DATABASES,
  MOCK_TABLES,
  MOCK_SCHEMAS,
  getMockEstimate,
} from './mock_data';

export function registerCatalogRoutes(router: IRouter) {
  // GET /api/log_rehydration/catalogs
  router.get({ path: `${API_BASE}/catalogs`, validate: false }, async (_ctx, _req, res) => {
    await delay(120);
    return res.ok({ body: { catalogs: MOCK_CATALOGS } });
  });

  // GET /api/log_rehydration/databases?catalogId=...
  router.get(
    {
      path: `${API_BASE}/databases`,
      validate: {
        query: schema.object({ catalogId: schema.string() }),
      },
    },
    async (_ctx, req, res) => {
      await delay(150);
      const { catalogId } = req.query;
      const databases = MOCK_DATABASES[catalogId] ?? [];
      return res.ok({ body: { databases } });
    }
  );

  // GET /api/log_rehydration/tables?databaseName=...
  router.get(
    {
      path: `${API_BASE}/tables`,
      validate: {
        query: schema.object({ databaseName: schema.string() }),
      },
    },
    async (_ctx, req, res) => {
      await delay(200);
      const { databaseName } = req.query;
      const tables = MOCK_TABLES[databaseName] ?? [];
      return res.ok({ body: { tables } });
    }
  );

  // GET /api/log_rehydration/schema?tableName=...
  router.get(
    {
      path: `${API_BASE}/schema`,
      validate: {
        query: schema.object({ tableName: schema.string() }),
      },
    },
    async (_ctx, req, res) => {
      await delay(300);
      const { tableName } = req.query;
      const tableSchema = MOCK_SCHEMAS[tableName];
      if (!tableSchema) {
        // Return a generic schema for unknown tables
        return res.ok({
          body: {
            schema: {
              tableName,
              databaseName: 'unknown',
              snapshotId: 'snap-' + Math.random().toString(16).slice(2, 10),
              snapshotTimestamp: new Date().toISOString(),
              icebergVersion: 2,
              columns: [
                { name: 'timestamp', type: 'timestamp', isPartition: true },
                { name: 'event_type', type: 'string', isPartition: false },
                { name: 'message', type: 'string', isPartition: false },
                { name: 'severity', type: 'string', isPartition: false },
              ],
            },
          },
        });
      }
      return res.ok({ body: { schema: tableSchema } });
    }
  );

  // POST /api/log_rehydration/estimate
  router.post(
    {
      path: `${API_BASE}/estimate`,
      validate: {
        body: schema.object({
          timeRangePreset: schema.string({ defaultValue: '7d' }),
          startTime: schema.maybe(schema.string()),
          endTime: schema.maybe(schema.string()),
          selectedColumns: schema.arrayOf(schema.string()),
          filters: schema.arrayOf(schema.any(), { defaultValue: [] }),
        }),
      },
    },
    async (_ctx, req, res) => {
      await delay(400);
      const { timeRangePreset } = req.body;
      const estimate = getMockEstimate(timeRangePreset);
      return res.ok({ body: { estimate } });
    }
  );
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
