import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeArrivalUncertainty,
  computeTransferEstimate,
  evaluateConnection,
  shouldAcceptTelemetry,
} from './engine.js';
import { Journey, TelemetryObservation } from './types.js';

function makeJourney(overrides: Partial<Journey> = {}): Journey {
  return {
    journeyId: 'j-test-1',
    passengerName: 'Aarav',
    transferStation: 'CNB',
    mobilityProfile: 'standard',
    leg1: {
      trainNumber: '12004',
      trainName: 'Lucknow Swarna Shatabdi',
      fromStation: 'NDLS',
      toStation: 'CNB',
      scheduledTime: '2026-12-17T05:45:00.000Z', // 11:15 IST
      expectedPlatform: 4,
    },
    leg2: {
      trainNumber: '14114',
      trainName: 'Link / Sangam Express',
      fromStation: 'CNB',
      toStation: 'PRYJ',
      scheduledTime: '2026-12-17T06:25:00.000Z', // 11:55 IST (40m scheduled layover)
      expectedPlatform: 9,
    },
    alertState: 'MONITORING',
    createdAt: '2026-12-17T03:00:00.000Z',
    updatedAt: '2026-12-17T04:30:00.000Z',
    telemetryHistory: [],
    alertHistory: [],
    ...overrides,
  };
}

test('computeTransferEstimate scales by platform gap, FOB crossing, and mobility', () => {
  const samePf = computeTransferEstimate('CNB', 4, 4, 'standard', 'moderate');
  const sameIsland = computeTransferEstimate('CNB', 4, 5, 'standard', 'moderate');
  const crossFob = computeTransferEstimate('CNB', 1, 9, 'standard', 'dense');
  const crossElderly = computeTransferEstimate('CNB', 1, 9, 'elderly_accessible', 'dense');

  assert.equal(samePf.breakdown.samePlatform, true);
  assert.equal(sameIsland.breakdown.sameIsland, true);
  assert.ok(samePf.expectedMinutes < sameIsland.expectedMinutes);
  assert.ok(sameIsland.expectedMinutes < crossFob.expectedMinutes);
  assert.ok(crossFob.expectedMinutes < crossElderly.expectedMinutes);
  assert.ok(crossElderly.p90Minutes > crossElderly.expectedMinutes);
});

test('computeArrivalUncertainty widens cone and adds drift when telemetry goes silent in severe fog', () => {
  const scheduled = '2026-12-17T05:45:00.000Z';
  const freshObs: TelemetryObservation = {
    trainNumber: '12004',
    observedAt: '2026-12-17T05:00:00.000Z',
    reportedDelayMinutes: 12,
    delayVelocityMinPerHour: 15,
    fogSeverity: 'severe',
    platform: 4,
    confidence: 0.85,
    source: 'ntes_feed',
  };

  const fresh = computeArrivalUncertainty(scheduled, freshObs, '2026-12-17T05:02:00.000Z');
  const stale = computeArrivalUncertainty(scheduled, freshObs, '2026-12-17T05:40:00.000Z');

  assert.ok(stale.stalenessMinutes >= 39);
  assert.ok(stale.projectedDriftMinutes > fresh.projectedDriftMinutes);
  assert.ok(stale.uncertaintyMinutes > fresh.uncertaintyMinutes);
});

test('shouldAcceptTelemetry rejects out-of-order and duplicate sequence packets', () => {
  const history: TelemetryObservation[] = [
    {
      trainNumber: '12004',
      observedAt: '2026-12-17T05:10:00.000Z',
      reportedDelayMinutes: 18,
      fogSeverity: 'dense',
      source: 'ntes_feed',
      sequenceId: 102,
    },
  ];

  const older = shouldAcceptTelemetry(history, {
    trainNumber: '12004',
    observedAt: '2026-12-17T05:05:00.000Z',
    reportedDelayMinutes: 10,
    fogSeverity: 'dense',
    source: 'crowd_probe',
    sequenceId: 101,
  });
  assert.equal(older.accept, false);

  const dup = shouldAcceptTelemetry(history, {
    trainNumber: '12004',
    observedAt: '2026-12-17T05:12:00.000Z',
    reportedDelayMinutes: 18,
    fogSeverity: 'dense',
    source: 'ntes_feed',
    sequenceId: 102,
  });
  assert.equal(dup.accept, false);
});

test('evaluateConnection triggers AT_RISK with alternative services and suppresses repeat spam', () => {
  const journey = makeJourney({
    leg1LatestTelemetry: {
      trainNumber: '12004',
      observedAt: '2026-12-17T05:10:00.000Z',
      reportedDelayMinutes: 35,
      delayVelocityMinPerHour: 12,
      fogSeverity: 'dense',
      platform: 2,
      confidence: 0.75,
      source: 'ntes_feed',
    },
  });

  const firstEval = evaluateConnection(journey, '2026-12-17T05:12:00.000Z');
  assert.equal(firstEval.nextState, 'AT_RISK');
  assert.equal(firstEval.shouldNotifySns, true);
  assert.equal(firstEval.notificationType, 'AT_RISK_ALERT');
  assert.ok(firstEval.recommendedAlternatives.length > 0);

  // Simulate another slightly jittered update 3 minutes later -> should suppress duplicate SNS
  const updatedJourney: Journey = {
    ...journey,
    alertState: firstEval.nextState,
    lastAlertedAt: '2026-12-17T05:12:00.000Z',
    latestEvaluation: firstEval,
    leg1LatestTelemetry: {
      trainNumber: '12004',
      observedAt: '2026-12-17T05:14:00.000Z',
      reportedDelayMinutes: 36,
      fogSeverity: 'dense',
      platform: 2,
      confidence: 0.78,
      source: 'ntes_feed',
    },
  };

  const secondEval = evaluateConnection(updatedJourney, '2026-12-17T05:15:00.000Z');
  assert.equal(secondEval.nextState, 'AT_RISK');
  assert.equal(secondEval.shouldNotifySns, false);
});

test('evaluateConnection triggers proactive STALE_BLACKOUT_HEADSUP when updates go silent', () => {
  const journey = makeJourney({
    leg1LatestTelemetry: {
      trainNumber: '12004',
      observedAt: '2026-12-17T04:40:00.000Z',
      reportedDelayMinutes: 14,
      fogSeverity: 'dense',
      platform: 4,
      confidence: 0.7,
      source: 'ntes_feed',
    },
  });

  const res = evaluateConnection(journey, '2026-12-17T05:20:00.000Z');
  assert.equal(res.isTelemetryStale, true);
  assert.ok(res.nextState === 'WATCH' || res.nextState === 'AT_RISK');
  assert.equal(res.shouldNotifySns, true);
});

test('evaluateConnection recovers to SAFE when Leg 2 is also delayed sufficiently', () => {
  const journey = makeJourney({
    alertState: 'AT_RISK',
    lastAlertedAt: '2026-12-17T05:12:00.000Z',
    leg1LatestTelemetry: {
      trainNumber: '12004',
      observedAt: '2026-12-17T05:15:00.000Z',
      reportedDelayMinutes: 30,
      fogSeverity: 'moderate',
      platform: 4,
      confidence: 0.9,
      source: 'ntes_feed',
    },
    leg2LatestTelemetry: {
      trainNumber: '14114',
      observedAt: '2026-12-17T05:16:00.000Z',
      reportedDelayMinutes: 55,
      fogSeverity: 'moderate',
      platform: 5,
      confidence: 0.9,
      source: 'station_radar',
    },
  });

  const res = evaluateConnection(journey, '2026-12-17T05:17:00.000Z');
  assert.equal(res.nextState, 'SAFE');
  assert.equal(res.shouldNotifySns, true);
  assert.equal(res.notificationType, 'RECOVERY_SAFE');
});
