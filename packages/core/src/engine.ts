import { STATIONS, TRAIN_SERVICES, formatOffsetTime } from './data.js';
import {
  AlertState,
  AlternativeService,
  FogSeverity,
  Journey,
  MobilityProfile,
  RiskEvaluation,
  StationProfile,
  TelemetryObservation,
  TransferEstimate,
} from './types.js';

const MOBILITY_MULTIPLIERS: Record<MobilityProfile, number> = {
  standard: 1.0,
  heavy_luggage: 1.35,
  elderly_accessible: 1.7,
};

const FOG_CROWD_PENALTY_MIN: Record<FogSeverity, number> = {
  clear: 0,
  moderate: 1.5,
  dense: 3.0,
  severe: 4.5,
};

const FOG_DRIFT_PER_MIN: Record<FogSeverity, number> = {
  clear: 0.03,
  moderate: 0.14,
  dense: 0.28,
  severe: 0.42,
};

const FOG_SPREAD_FACTOR: Record<FogSeverity, number> = {
  clear: 1.2,
  moderate: 2.1,
  dense: 3.2,
  severe: 4.4,
};

const DEFAULT_STATION: StationProfile = {
  code: 'CUSTOM',
  name: 'Junction Station',
  city: 'Corridor',
  platforms: 8,
  islandPairs: [
    [2, 3],
    [4, 5],
    [6, 7],
  ],
  fobClimbMinutes: 4.5,
  perPlatformGapMinutes: 0.85,
  fogCongestionFactor: 1.25,
  hasEscalators: true,
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function addMinutesIso(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * 60_000).toISOString();
}

function diffMinutes(laterIso: string, earlierIso: string): number {
  return (new Date(laterIso).getTime() - new Date(earlierIso).getTime()) / 60_000;
}

/** Formats an ISO timestamp in Indian Standard Time (UTC+05:30), e.g. "13:09 IST". */
export function formatIstTime(iso: string): string {
  const istMs = new Date(iso).getTime() + 330 * 60_000;
  const d = new Date(istMs);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm} IST`;
}

export function getStationProfile(stationCode: string): StationProfile {
  return STATIONS[stationCode.toUpperCase()] ?? { ...DEFAULT_STATION, code: stationCode.toUpperCase() };
}

/**
 * Computes platform-to-platform transfer time distribution accounting for:
 * - Same platform vs shared island vs Foot-Over-Bridge (FOB) crossing
 * - Unknown platform uncertainty
 * - Passenger mobility / luggage profile
 * - Winter fog platform crowding
 */
export function computeTransferEstimate(
  stationCode: string,
  leg1Platform: number | null | undefined,
  leg2Platform: number | null | undefined,
  mobilityProfile: MobilityProfile = 'standard',
  fogSeverity: FogSeverity = 'moderate'
): TransferEstimate {
  const station = getStationProfile(stationCode);
  const mobilityMultiplier = MOBILITY_MULTIPLIERS[mobilityProfile];
  const fogCrowdPenaltyMinutes = round1(
    FOG_CROWD_PENALTY_MIN[fogSeverity] * station.fogCongestionFactor
  );

  const p1 = leg1Platform ?? null;
  const p2 = leg2Platform ?? null;
  const platformUnknown = p1 === null || p2 === null;
  const samePlatform = !platformUnknown && p1 === p2;

  const sameIsland =
    !platformUnknown &&
    !samePlatform &&
    station.islandPairs.some(
      ([a, b]) => (a === p1 && b === p2) || (a === p2 && b === p1)
    );

  let platformGap = 0;
  let baseWalkMinutes = 2.0;
  let bridgePenaltyMinutes = 0;
  let unknownSpread = 0;

  if (samePlatform) {
    platformGap = 0;
    baseWalkMinutes = 1.8;
    bridgePenaltyMinutes = 0;
  } else if (sameIsland) {
    platformGap = 1;
    baseWalkMinutes = 2.8;
    bridgePenaltyMinutes = 0;
  } else if (platformUnknown) {
    platformGap = Math.max(2, Math.ceil(station.platforms * 0.4));
    baseWalkMinutes = 2.5 + platformGap * station.perPlatformGapMinutes;
    bridgePenaltyMinutes = station.fobClimbMinutes;
    unknownSpread = 4.5;
  } else {
    platformGap = Math.abs(p1 - p2);
    baseWalkMinutes = 2.2 + platformGap * station.perPlatformGapMinutes;
    bridgePenaltyMinutes = station.fobClimbMinutes;
  }

  const rawExpected =
    (baseWalkMinutes + bridgePenaltyMinutes) * mobilityMultiplier + fogCrowdPenaltyMinutes;
  const expectedMinutes = round1(rawExpected);
  const minMinutes = round1(
    Math.max(1.5, (baseWalkMinutes * 0.8 + bridgePenaltyMinutes * 0.75) * mobilityMultiplier)
  );
  const p90Minutes = round1(
    rawExpected * (samePlatform ? 1.25 : 1.32) + unknownSpread + (fogSeverity === 'severe' ? 2.0 : 0.8)
  );

  return {
    minMinutes,
    expectedMinutes,
    p90Minutes,
    breakdown: {
      samePlatform,
      sameIsland,
      platformUnknown,
      leg1Platform: p1,
      leg2Platform: p2,
      platformGap,
      baseWalkMinutes: round1(baseWalkMinutes),
      bridgePenaltyMinutes: round1(bridgePenaltyMinutes),
      mobilityMultiplier,
      fogCrowdPenaltyMinutes,
    },
  };
}

/**
 * Checks whether an incoming telemetry packet is fresher than what we already hold,
 * protecting the connection evaluator from out-of-order or duplicate patchy packets.
 */
export function shouldAcceptTelemetry(
  existingHistory: TelemetryObservation[],
  incoming: TelemetryObservation
): { accept: boolean; reason: string } {
  const sameTrain = existingHistory.filter((item) => item.trainNumber === incoming.trainNumber);
  if (sameTrain.length === 0) {
    return { accept: true, reason: 'First observation for train' };
  }

  if (
    incoming.sequenceId !== undefined &&
    sameTrain.some((item) => item.sequenceId === incoming.sequenceId)
  ) {
    return { accept: false, reason: `Duplicate sequenceId ${incoming.sequenceId}` };
  }

  const newestTime = sameTrain.reduce((max, item) => {
    const t = new Date(item.observedAt).getTime();
    return t > max ? t : max;
  }, 0);

  const incomingTime = new Date(incoming.observedAt).getTime();
  if (incomingTime < newestTime) {
    return {
      accept: false,
      reason: `Out-of-order stale packet (${incoming.observedAt} older than newest ${new Date(newestTime).toISOString()})`,
    };
  }

  return { accept: true, reason: 'Fresher observation accepted' };
}

export interface ArrivalUncertaintyResult {
  scheduled: string;
  expected: string;
  optimistic: string;
  pessimistic: string;
  reportedDelayMinutes: number;
  projectedDriftMinutes: number;
  uncertaintyMinutes: number;
  stalenessMinutes: number;
  fogSeverity: FogSeverity;
}

/**
 * Projects arrival window under patchy telemetry.
 * When feeds go silent in fog, the uncertainty cone widens and expected delay drifts upward.
 */
export function computeArrivalUncertainty(
  scheduledArrivalIso: string,
  latestTelemetry: TelemetryObservation | undefined,
  nowIso: string
): ArrivalUncertaintyResult {
  const nowMs = new Date(nowIso).getTime();
  const scheduledMs = new Date(scheduledArrivalIso).getTime();
  const minutesToScheduled = (scheduledMs - nowMs) / 60_000;

  const fogSeverity: FogSeverity = latestTelemetry?.fogSeverity ?? 'moderate';
  const reportedDelayMinutes = latestTelemetry?.reportedDelayMinutes ?? 0;
  const confidence = clamp(latestTelemetry?.confidence ?? (latestTelemetry ? 0.8 : 0.45), 0.1, 1.0);

  let stalenessMinutes = 0;
  if (latestTelemetry) {
    stalenessMinutes = Math.max(0, (nowMs - new Date(latestTelemetry.observedAt).getTime()) / 60_000);
  } else if (minutesToScheduled <= 120) {
    // No telemetry received yet even though train should be approaching
    stalenessMinutes = Math.max(10, Math.min(45, 120 - minutesToScheduled));
  }

  const staleBeyondGrace = Math.max(0, stalenessMinutes - 5);
  const velocity = latestTelemetry?.delayVelocityMinPerHour ?? 0;
  const velocityDrift =
    velocity > 0
      ? Math.min(20, (velocity / 60) * Math.min(stalenessMinutes, 45))
      : Math.max(-5, (velocity / 60) * Math.min(stalenessMinutes, 15));

  const fogDrift = Math.min(35, staleBeyondGrace * FOG_DRIFT_PER_MIN[fogSeverity]);
  const projectedDriftMinutes = round1(Math.max(-5, fogDrift + velocityDrift));

  const uncertaintyMinutes = round1(
    Math.max(
      2.5,
      Math.sqrt(Math.max(1, stalenessMinutes)) * FOG_SPREAD_FACTOR[fogSeverity] +
        (1 - confidence) * 10
    )
  );

  const totalExpectedDelay = reportedDelayMinutes + projectedDriftMinutes;
  const expected = addMinutesIso(scheduledArrivalIso, totalExpectedDelay);
  const optimistic = addMinutesIso(expected, -Math.min(uncertaintyMinutes * 0.55, Math.max(2, totalExpectedDelay * 0.25 + 3)));
  const pessimistic = addMinutesIso(expected, uncertaintyMinutes);

  return {
    scheduled: scheduledArrivalIso,
    expected,
    optimistic,
    pessimistic,
    reportedDelayMinutes: round1(reportedDelayMinutes),
    projectedDriftMinutes,
    uncertaintyMinutes,
    stalenessMinutes: round1(stalenessMinutes),
    fogSeverity,
  };
}

/**
 * Finds realistic next onward services from transferStation -> destination
 * after the passenger's estimated arrival + platform change time.
 */
export function findAlternativeServices(
  transferStation: string,
  destinationStation: string,
  originalLeg2TrainNumber: string,
  expectedArrivalIso: string,
  pessimisticArrivalIso: string,
  expectedTransferMinutes: number,
  fogSeverity: FogSeverity
): AlternativeService[] {
  const baselineDayIso = expectedArrivalIso;
  const earliestExpectedCatchMs =
    new Date(expectedArrivalIso).getTime() + expectedTransferMinutes * 60_000;
  const earliestPessimisticCatchMs =
    new Date(pessimisticArrivalIso).getTime() + expectedTransferMinutes * 60_000;

  // Typical ambient fog delay for onward corridor trains
  const corridorFogDelay =
    fogSeverity === 'severe' ? 22 : fogSeverity === 'dense' ? 14 : fogSeverity === 'moderate' ? 6 : 0;

  const candidates: AlternativeService[] = [];

  for (const service of TRAIN_SERVICES) {
    if (service.trainNumber === originalLeg2TrainNumber) continue;

    const boardIdx = service.stops.findIndex((s) => s.stationCode === transferStation);
    const alightIdx = service.stops.findIndex((s) => s.stationCode === destinationStation);
    if (boardIdx === -1 || alightIdx === -1 || alightIdx <= boardIdx) continue;

    const boardStop = service.stops[boardIdx];
    const alightStop = service.stops[alightIdx];
    const depOffset = boardStop.departureOffsetMinutes ?? boardStop.arrivalOffsetMinutes;
    const arrOffset = alightStop.arrivalOffsetMinutes ?? alightStop.departureOffsetMinutes;
    if (depOffset === null || arrOffset === null) continue;

    // Check today and next day (+1440 min) so late-night missed connections still get morning trains
    for (const dayShift of [0, 1440]) {
      const scheduledDeparture = formatOffsetTime(baselineDayIso, depOffset + dayShift);
      const scheduledArrival = formatOffsetTime(baselineDayIso, arrOffset + dayShift);
      const estimatedDeparture = addMinutesIso(scheduledDeparture, corridorFogDelay);
      const estDepMs = new Date(estimatedDeparture).getTime();

      const bufferAfterExpectedMinutes = round1((estDepMs - earliestExpectedCatchMs) / 60_000);
      const bufferAfterPessimisticMinutes = round1((estDepMs - earliestPessimisticCatchMs) / 60_000);

      if (bufferAfterExpectedMinutes >= -2 && bufferAfterExpectedMinutes <= 720) {
        let feasibility: AlternativeService['feasibility'] = 'BACKUP_ONLY';
        if (bufferAfterPessimisticMinutes >= 12) {
          feasibility = 'COMFORTABLE';
        } else if (bufferAfterExpectedMinutes >= 6) {
          feasibility = 'TIGHT';
        }

        candidates.push({
          trainNumber: service.trainNumber,
          trainName: service.trainName,
          category: service.category,
          fromStation: transferStation,
          toStation: destinationStation,
          scheduledDeparture,
          estimatedDeparture,
          scheduledArrival,
          platform: boardStop.defaultPlatform,
          bufferAfterExpectedMinutes,
          bufferAfterPessimisticMinutes,
          feasibility,
          fogDelayMinutes: corridorFogDelay,
        });
      }
    }
  }

  return candidates
    .sort(
      (a, b) =>
        new Date(a.estimatedDeparture).getTime() - new Date(b.estimatedDeparture).getTime()
    )
    .slice(0, 4);
}

export interface EvaluateOptions {
  /** Minimum minutes between repeat SNS alerts unless severity worsens sharply */
  cooldownMinutes?: number;
}

/**
 * Core Fog Mode Decision Engine:
 * Combines arrival uncertainty from patchy telemetry, dynamic platform-change time,
 * Leg 2 departure delay, and anti-spam hysteresis to decide both AlertState and SNS dispatch.
 */
export function evaluateConnection(
  journey: Journey,
  nowIso: string = new Date().toISOString(),
  options: EvaluateOptions = {}
): RiskEvaluation {
  const cooldownMinutes = options.cooldownMinutes ?? 15;
  const previousState = journey.alertState;

  const arrival = computeArrivalUncertainty(
    journey.leg1.scheduledTime,
    journey.leg1LatestTelemetry,
    nowIso
  );

  const leg1Platform =
    journey.leg1LatestTelemetry?.platform ?? journey.leg1.expectedPlatform ?? null;
  const leg2Platform =
    journey.leg2LatestTelemetry?.platform ?? journey.leg2.expectedPlatform ?? null;

  const transfer = computeTransferEstimate(
    journey.transferStation,
    leg1Platform,
    leg2Platform,
    journey.mobilityProfile,
    arrival.fogSeverity
  );

  const leg2Delay = Math.max(0, journey.leg2LatestTelemetry?.reportedDelayMinutes ?? 0);
  const leg2EstimatedDeparture = addMinutesIso(journey.leg2.scheduledTime, leg2Delay);

  const expectedSlack = round1(
    diffMinutes(leg2EstimatedDeparture, arrival.expected) - transfer.expectedMinutes
  );
  const pessimisticSlack = round1(
    diffMinutes(leg2EstimatedDeparture, arrival.pessimistic) - transfer.p90Minutes
  );
  const optimisticSlack = round1(
    diffMinutes(leg2EstimatedDeparture, arrival.optimistic) - transfer.minMinutes
  );

  const arrivalSpread = Math.max(
    2,
    (diffMinutes(arrival.pessimistic, arrival.expected)) / 1.28
  );
  const transferSpread = Math.max(1.5, (transfer.p90Minutes - transfer.expectedMinutes) / 1.28);
  const combinedSigma = Math.sqrt(arrivalSpread ** 2 + transferSpread ** 2);
  const z = expectedSlack / combinedSigma;
  const missProbability = round1(clamp(1 / (1 + Math.exp(1.65 * z)), 0.01, 0.99));

  const minutesToScheduledArrival = diffMinutes(journey.leg1.scheduledTime, nowIso);
  const minutesPastLeg2Departure = diffMinutes(nowIso, leg2EstimatedDeparture);
  const isTelemetryStale = arrival.stalenessMinutes >= 15;

  let nextState: AlertState = previousState;
  const factors: string[] = [];

  if (journey.leg1LatestTelemetry?.arrivedAtTransfer) {
    const actualSlack = round1(
      diffMinutes(leg2EstimatedDeparture, journey.leg1LatestTelemetry.observedAt) -
        transfer.minMinutes
    );
    if (actualSlack >= 0) {
      nextState = 'COMPLETED';
      factors.push(
        `Leg 1 arrived at ${journey.transferStation}; ${actualSlack} min available after minimum transfer (${transfer.minMinutes} min).`
      );
    } else {
      nextState = 'MISSED';
      factors.push(
        `Leg 1 arrived after Leg 2 cut-off (${Math.abs(actualSlack)} min short of ${transfer.minMinutes} min minimum transfer).`
      );
    }
  } else if (minutesPastLeg2Departure > 8) {
    nextState = 'MISSED';
    factors.push(`Leg 2 (${journey.leg2.trainNumber}) has already departed.`);
  } else {
    // Hysteresis thresholds prevent alert flapping under noisy updates
    const wasAtRisk = previousState === 'AT_RISK';
    const wasWatch = previousState === 'WATCH';

    if (
      missProbability >= (wasAtRisk ? 0.45 : 0.65) ||
      expectedSlack < (wasAtRisk ? 2 : 0)
    ) {
      nextState = 'AT_RISK';
    } else if (
      missProbability >= (wasWatch ? 0.22 : 0.35) ||
      pessimisticSlack < 4 ||
      (isTelemetryStale && minutesToScheduledArrival <= 90 && optimisticSlack < 28)
    ) {
      nextState = 'WATCH';
    } else if (pessimisticSlack >= 18 && !isTelemetryStale && missProbability <= 0.15) {
      nextState = 'SAFE';
    } else {
      nextState = 'MONITORING';
    }
  }

  // Diagnostic factors for UI & SNS rationale
  if (arrival.reportedDelayMinutes > 0) {
    factors.push(`Leg 1 running ${arrival.reportedDelayMinutes} min late.`);
  }
  if (isTelemetryStale) {
    factors.push(
      `Patchy feed: no train update for ${arrival.stalenessMinutes} min (+${arrival.projectedDriftMinutes} min fog drift, ±${arrival.uncertaintyMinutes} min uncertainty).`
    );
  }
  if (transfer.breakdown.platformUnknown) {
    factors.push(
      `Platform unconfirmed at ${journey.transferStation}: budgeting ${transfer.expectedMinutes}–${transfer.p90Minutes} min transfer.`
    );
  } else if (transfer.breakdown.samePlatform) {
    factors.push(`Same-platform transfer (PF ${leg1Platform}): fast ${transfer.expectedMinutes} min buffer.`);
  } else {
    factors.push(
      `Platform change PF ${leg1Platform} → PF ${leg2Platform} (${transfer.breakdown.sameIsland ? 'same island' : 'FOB crossing'}): ${transfer.expectedMinutes} min expected (${transfer.p90Minutes} min p90).`
    );
  }
  if (leg2Delay > 0) {
    factors.push(`Leg 2 (${journey.leg2.trainNumber}) is also delayed by ${leg2Delay} min, helping your margin.`);
  }

  const recommendedAlternatives = findAlternativeServices(
    journey.transferStation,
    journey.leg2.toStation,
    journey.leg2.trainNumber,
    arrival.expected,
    arrival.pessimistic,
    transfer.expectedMinutes,
    arrival.fogSeverity
  );

  // Decide whether to publish an SNS alert right now
  const minutesSinceLastAlert = journey.lastAlertedAt
    ? diffMinutes(nowIso, journey.lastAlertedAt)
    : Infinity;
  const cooldownElapsed = minutesSinceLastAlert >= cooldownMinutes;

  const prevEval = journey.latestEvaluation;
  const slackDroppedSharply =
    prevEval !== undefined && expectedSlack <= prevEval.marginMinutes.expected - 7;
  const platformSwappedWorse =
    prevEval !== undefined &&
    transfer.expectedMinutes >= prevEval.transferEstimate.expectedMinutes + 4;

  let shouldNotifySns = false;
  let notificationType: RiskEvaluation['notificationType'] = 'NONE';
  let notificationReason = 'State stable or within safe margin; no SNS alert needed.';

  if (nextState === 'MISSED' && previousState !== 'MISSED') {
    shouldNotifySns = true;
    notificationType = 'MISSED_CONNECTION';
    notificationReason = `Connection missed at ${journey.transferStation}; sending next available services.`;
  } else if (nextState === 'AT_RISK') {
    if (previousState !== 'AT_RISK') {
      shouldNotifySns = true;
      notificationType = 'AT_RISK_ALERT';
      notificationReason = `Connection moved to AT_RISK (${Math.round(missProbability * 100)}% miss risk, ${expectedSlack} min expected slack).`;
    } else if (platformSwappedWorse && cooldownElapsed) {
      shouldNotifySns = true;
      notificationType = 'PLATFORM_CHANGE_ESCALATION';
      notificationReason = `Platform change increased transfer time to ${transfer.expectedMinutes} min while AT_RISK.`;
    } else if (slackDroppedSharply && cooldownElapsed) {
      shouldNotifySns = true;
      notificationType = 'AT_RISK_ALERT';
      notificationReason = `Expected margin deteriorated sharply to ${expectedSlack} min.`;
    } else {
      notificationReason = `Already AT_RISK (cooldown ${Math.max(0, Math.round(cooldownMinutes - minutesSinceLastAlert))} min remaining); suppressing duplicate SNS.`;
    }
  } else if (
    nextState === 'WATCH' &&
    isTelemetryStale &&
    minutesToScheduledArrival <= 90 &&
    (previousState !== 'WATCH' || minutesSinceLastAlert >= 20)
  ) {
    shouldNotifySns = true;
    notificationType = 'STALE_BLACKOUT_HEADSUP';
    notificationReason = `Telemetry blackout (${arrival.stalenessMinutes} min stale) near transfer window; sending proactive Fog Mode heads-up.`;
  } else if (
    (nextState === 'SAFE' || nextState === 'COMPLETED') &&
    (previousState === 'AT_RISK' || previousState === 'WATCH')
  ) {
    shouldNotifySns = true;
    notificationType = 'RECOVERY_SAFE';
    notificationReason = `Connection recovered to ${nextState} (${expectedSlack} min slack).`;
  }

  const topAlt = recommendedAlternatives[0];
  const altSnippet = topAlt
    ? ` Next viable service: ${topAlt.trainNumber} ${topAlt.trainName} (dep ${formatIstTime(topAlt.estimatedDeparture)}, PF ${topAlt.platform}).`
    : '';

  const summary = `[${nextState}] ${Math.round(missProbability * 100)}% miss risk • Expected slack ${expectedSlack} min (worst-case ${pessimisticSlack} min) • Transfer ${transfer.expectedMinutes} min at ${journey.transferStation}.${altSnippet}`;

  return {
    evaluatedAt: nowIso,
    previousState,
    nextState,
    missProbability,
    stalenessMinutes: arrival.stalenessMinutes,
    isTelemetryStale,
    fogSeverity: arrival.fogSeverity,
    arrivalEstimate: {
      scheduled: arrival.scheduled,
      expected: arrival.expected,
      optimistic: arrival.optimistic,
      pessimistic: arrival.pessimistic,
      reportedDelayMinutes: arrival.reportedDelayMinutes,
      projectedDriftMinutes: arrival.projectedDriftMinutes,
      uncertaintyMinutes: arrival.uncertaintyMinutes,
    },
    leg2Estimate: {
      scheduledDeparture: journey.leg2.scheduledTime,
      estimatedDeparture: leg2EstimatedDeparture,
      reportedDelayMinutes: round1(leg2Delay),
    },
    transferEstimate: transfer,
    marginMinutes: {
      optimistic: optimisticSlack,
      expected: expectedSlack,
      pessimistic: pessimisticSlack,
    },
    shouldNotifySns,
    notificationType,
    notificationReason,
    recommendedAlternatives,
    summary,
    factors,
  };
}
