import type {
  FogSeverity,
  Journey,
  MobilityProfile,
  StationProfile,
  TelemetryObservation,
  TrainService,
} from '@fogmod/core';

export type DemoScenarioId =
  | 'reset_baseline'
  | 'dense_fog_delay'
  | 'telemetry_blackout_35m'
  | 'platform_swap_far'
  | 'leg2_also_delayed'
  | 'out_of_order_packet';

export interface CreateJourneyPayload {
  passengerName: string;
  contactEmail?: string;
  transferStation: string;
  mobilityProfile: MobilityProfile;
  leg1: {
    trainNumber: string;
    trainName: string;
    fromStation: string;
    toStation: string;
    scheduledTime: string;
    expectedPlatform: number | null;
  };
  leg2: {
    trainNumber: string;
    trainName: string;
    fromStation: string;
    toStation: string;
    scheduledTime: string;
    expectedPlatform: number | null;
  };
  initialFogSeverity: FogSeverity;
  initialDelayMinutes: number;
}

function sanitizeApiBase(baseUrl: string): string {
  const parsed = new URL(baseUrl.trim());
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('API URL must use http or https');
  }
  const host = parsed.hostname.toLowerCase();
  const allowedHost =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.amazonaws.com');
  if (!allowedHost) {
    throw new Error('API URL host must be localhost or an AWS API Gateway domain');
  }
  let pathname = parsed.pathname;
  while (pathname.endsWith('/')) {
    pathname = pathname.slice(0, -1);
  }
  return `${parsed.origin}${pathname}`;
}

async function request<T>(baseUrl: string, path: string, init?: RequestInit): Promise<T> {
  const cleanBase = sanitizeApiBase(baseUrl);
  const res = await fetch(`${cleanBase}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const fogApi = {
  health: (baseUrl: string) =>
    request<{ ok: boolean; mode: 'aws' | 'local'; timestamp: string }>(baseUrl, '/health'),

  metadata: (baseUrl: string) =>
    request<{ stations: StationProfile[]; trains: TrainService[] }>(baseUrl, '/metadata'),

  listJourneys: (baseUrl: string) =>
    request<{ journeys: Journey[]; mode: 'aws' | 'local' }>(baseUrl, '/journeys'),

  createJourney: (baseUrl: string, payload: CreateJourneyPayload) =>
    request<{ journey: Journey }>(baseUrl, '/journeys', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteJourney: (baseUrl: string, journeyId: string) =>
    request<{ deleted: boolean }>(baseUrl, `/journeys/${encodeURIComponent(journeyId)}`, {
      method: 'DELETE',
    }),

  evaluateJourney: (baseUrl: string, journeyId: string) =>
    request<{ journey: Journey }>(
      baseUrl,
      `/journeys/${encodeURIComponent(journeyId)}/evaluate`,
      { method: 'POST' }
    ),

  sendTelemetry: (baseUrl: string, journeyId: string, obs: TelemetryObservation) =>
    request<{ accepted: number; journey: Journey }>(
      baseUrl,
      `/journeys/${encodeURIComponent(journeyId)}/telemetry`,
      {
        method: 'POST',
        body: JSON.stringify(obs),
      }
    ),

  simulateScenario: (baseUrl: string, journeyId: string, scenario: DemoScenarioId) =>
    request<{ journey: Journey; note: string }>(
      baseUrl,
      `/journeys/${encodeURIComponent(journeyId)}/simulate`,
      {
        method: 'POST',
        body: JSON.stringify({ scenario }),
      }
    ),

  runWatchdogTick: (baseUrl: string) =>
    request<{ evaluatedCount: number; alertsSent: number; journeys: Journey[] }>(
      baseUrl,
      '/watchdog/tick',
      { method: 'POST' }
    ),
};
