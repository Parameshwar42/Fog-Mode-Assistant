import fs from 'node:fs';
import path from 'node:path';
import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { TelemetryObservation } from '@fogmod/core';
import { getService } from '../runtime.js';
import { CreateJourneyRequest, DemoScenarioId } from '../services/fogmod-service.js';

const WEB_DIR = path.join(__dirname, 'web');

function tryServeStatic(cleanPath: string): APIGatewayProxyResultV2 | null {
  if (!fs.existsSync(WEB_DIR)) return null;

  let relPath: string | null = null;
  if (cleanPath === '/' || cleanPath === '/index.html') {
    relPath = 'index.html';
  } else if (cleanPath.startsWith('/assets/')) {
    const safeName = path.basename(cleanPath);
    if (safeName && !safeName.includes('..')) {
      relPath = path.join('assets', safeName);
    }
  }

  if (!relPath) return null;
  const fullPath = path.join(WEB_DIR, relPath);
  if (!fs.existsSync(fullPath)) return null;

  const ext = path.extname(fullPath).toLowerCase();
  const contentType =
    ext === '.html'
      ? 'text/html; charset=utf-8'
      : ext === '.js'
        ? 'application/javascript; charset=utf-8'
        : ext === '.css'
          ? 'text/css; charset=utf-8'
          : 'application/octet-stream';

  return {
    statusCode: 200,
    headers: {
      'Content-Type': contentType,
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
    },
    body: fs.readFileSync(fullPath, 'utf8'),
  };
}

const CORS_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
};

function json(statusCode: number, body: unknown): APIGatewayProxyResultV2 {
  return {
    statusCode,
    headers: CORS_HEADERS,
    body: JSON.stringify(body),
  };
}

export async function routeRequest(
  method: string,
  path: string,
  rawBody?: string | null
): Promise<APIGatewayProxyResultV2> {
  if (method === 'OPTIONS') {
    return { statusCode: 204, headers: CORS_HEADERS, body: '' };
  }

  const { service, store, mode } = getService();
  let cleanPath = path || '/';
  while (cleanPath.length > 1 && cleanPath.endsWith('/')) {
    cleanPath = cleanPath.slice(0, -1);
  }

  try {
    if (method === 'GET') {
      const staticRes = tryServeStatic(cleanPath);
      if (staticRes) return staticRes;
    }

    if (method === 'GET' && cleanPath === '/health') {
      return json(200, {
        ok: true,
        service: 'fogmod-api',
        mode,
        timestamp: new Date().toISOString(),
      });
    }

    if (method === 'GET' && cleanPath === '/metadata') {
      return json(200, service.getMetadata());
    }

    if (method === 'GET' && cleanPath === '/journeys') {
      const journeys = await store.listJourneys();
      return json(200, { journeys, mode });
    }

    if (method === 'POST' && cleanPath === '/journeys') {
      const body = JSON.parse(rawBody || '{}') as CreateJourneyRequest;
      if (!body.transferStation || !body.leg1?.trainNumber || !body.leg2?.trainNumber) {
        return json(400, { error: 'transferStation, leg1, and leg2 are required.' });
      }
      const journey = await service.createJourney(body);
      return json(201, { journey });
    }

    if (method === 'POST' && cleanPath === '/watchdog/tick') {
      const result = await service.runWatchdogTick();
      return json(200, result);
    }

    if (method === 'POST' && cleanPath === '/telemetry') {
      const body = JSON.parse(rawBody || '{}') as {
        observation?: TelemetryObservation;
        journeyId?: string;
      };
      const observation = body.observation ?? (body as unknown as TelemetryObservation);
      if (!observation?.trainNumber) {
        return json(400, { error: 'observation.trainNumber is required.' });
      }
      const res = await service.ingestTelemetry(observation, body.journeyId);
      return json(202, res);
    }

    const journeyMatch = cleanPath.match(/^\/journeys\/([^/]+)$/);
    if (journeyMatch) {
      const journeyId = decodeURIComponent(journeyMatch[1]);
      if (method === 'GET') {
        const journey = await store.getJourney(journeyId);
        if (!journey) return json(404, { error: 'Journey not found' });
        return json(200, { journey });
      }
      if (method === 'DELETE') {
        await store.deleteJourney(journeyId);
        return json(200, { deleted: true, journeyId });
      }
    }

    const evalMatch = cleanPath.match(/^\/journeys\/([^/]+)\/evaluate$/);
    if (method === 'POST' && evalMatch) {
      const journeyId = decodeURIComponent(evalMatch[1]);
      const journey = await service.evaluateJourneyNow(journeyId);
      if (!journey) return json(404, { error: 'Journey not found' });
      return json(200, { journey });
    }

    const telMatch = cleanPath.match(/^\/journeys\/([^/]+)\/telemetry$/);
    if (method === 'POST' && telMatch) {
      const journeyId = decodeURIComponent(telMatch[1]);
      const observation = JSON.parse(rawBody || '{}') as TelemetryObservation;
      if (!observation?.trainNumber) {
        return json(400, { error: 'trainNumber is required.' });
      }
      const res = await service.ingestTelemetry(observation, journeyId);
      const journey = await store.getJourney(journeyId);
      return json(200, { ...res, journey });
    }

    const simMatch = cleanPath.match(/^\/journeys\/([^/]+)\/simulate$/);
    if (method === 'POST' && simMatch) {
      const journeyId = decodeURIComponent(simMatch[1]);
      const body = JSON.parse(rawBody || '{}') as { scenario?: DemoScenarioId };
      if (!body.scenario) {
        return json(400, { error: 'scenario is required.' });
      }
      const res = await service.simulateScenario(journeyId, body.scenario);
      if (!res.journey) return json(404, { error: 'Journey not found' });
      return json(200, res);
    }

    return json(404, { error: `Route not found: ${method} ${cleanPath}` });
  } catch (err) {
    console.error('API Error:', err);
    return json(500, {
      error: err instanceof Error ? err.message : 'Internal server error',
    });
  }
}

export async function handler(
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> {
  const method = event.requestContext.http.method.toUpperCase();
  const path = event.rawPath || '/';
  return routeRequest(method, path, event.body);
}
