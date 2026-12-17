import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { TelemetryObservation } from '@fogmod/core';
import { getService } from '../runtime.js';

export async function handler(
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> {
  const { service } = getService();
  try {
    const body = JSON.parse(event.body || '{}') as {
      observation?: TelemetryObservation;
      journeyId?: string;
    };
    const observation = body.observation ?? (body as unknown as TelemetryObservation);
    if (!observation?.trainNumber || !observation?.observedAt) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'trainNumber and observedAt are required' }),
      };
    }

    const res = await service.ingestTelemetry(observation, body.journeyId);
    return {
      statusCode: 202,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(res),
    };
  } catch (err) {
    console.error('Ingestor Error:', err);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: err instanceof Error ? err.message : 'Ingest failed' }),
    };
  }
}
