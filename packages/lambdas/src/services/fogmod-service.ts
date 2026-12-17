import {
  AlertAuditEntry,
  DecisionLogEntry,
  FogSeverity,
  Journey,
  JourneyLegInput,
  MobilityProfile,
  RiskEvaluation,
  STATIONS,
  TRAIN_SERVICES,
  TelemetryObservation,
  evaluateConnection,
  shouldAcceptTelemetry,
} from '@fogmod/core';
import { EventBusPublisher, TrainTelemetryEventDetail } from '../bus.js';
import { AlertNotifier } from '../notifier.js';
import { JourneyStore } from '../store.js';

export interface CreateJourneyRequest {
  passengerName: string;
  contactEmail?: string;
  contactPhone?: string;
  transferStation: string;
  mobilityProfile?: MobilityProfile;
  leg1: JourneyLegInput;
  leg2: JourneyLegInput;
  initialFogSeverity?: FogSeverity;
  initialDelayMinutes?: number;
}

export type DemoScenarioId =
  | 'reset_baseline'
  | 'dense_fog_delay'
  | 'telemetry_blackout_35m'
  | 'platform_swap_far'
  | 'leg2_also_delayed'
  | 'out_of_order_packet';

export class FogModeService {
  constructor(
    private readonly store: JourneyStore,
    private readonly bus: EventBusPublisher,
    private readonly notifier: AlertNotifier
  ) {}

  async createJourney(
    req: CreateJourneyRequest,
    nowIso: string = new Date().toISOString()
  ): Promise<Journey> {
    const journeyId = `j-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

    const initialTelemetry: TelemetryObservation | undefined =
      req.initialDelayMinutes !== undefined || req.initialFogSeverity !== undefined
        ? {
            trainNumber: req.leg1.trainNumber,
            observedAt: nowIso,
            reportedDelayMinutes: req.initialDelayMinutes ?? 0,
            delayVelocityMinPerHour: (req.initialDelayMinutes ?? 0) > 10 ? 12 : 0,
            fogSeverity: req.initialFogSeverity ?? 'moderate',
            platform: req.leg1.expectedPlatform ?? null,
            confidence: 0.85,
            source: 'ntes_feed',
            sequenceId: Date.now(),
            note: 'Initial journey baseline telemetry',
          }
        : undefined;

    const journey: Journey = {
      journeyId,
      passengerName: req.passengerName.trim() || 'Traveler',
      contactEmail: req.contactEmail?.trim() || undefined,
      contactPhone: req.contactPhone?.trim() || undefined,
      transferStation: req.transferStation.toUpperCase(),
      mobilityProfile: req.mobilityProfile ?? 'standard',
      leg1: {
        ...req.leg1,
        fromStation: req.leg1.fromStation.toUpperCase(),
        toStation: req.leg1.toStation.toUpperCase(),
      },
      leg2: {
        ...req.leg2,
        fromStation: req.leg2.fromStation.toUpperCase(),
        toStation: req.leg2.toStation.toUpperCase(),
      },
      alertState: 'MONITORING',
      createdAt: nowIso,
      updatedAt: nowIso,
      leg1LatestTelemetry: initialTelemetry,
      telemetryHistory: initialTelemetry ? [initialTelemetry] : [],
      alertHistory: [],
      decisionHistory: [],
    };

    const evaluation = evaluateConnection(journey, nowIso);
    journey.alertState = evaluation.nextState;
    journey.latestEvaluation = evaluation;

    if (evaluation.shouldNotifySns) {
      await this.dispatchSnsAndRecord(journey, evaluation, nowIso);
    } else {
      this.recordDecision(journey, evaluation, nowIso);
    }

    return this.store.createJourney(journey);
  }

  async ingestTelemetry(
    observation: TelemetryObservation,
    targetJourneyId?: string,
    nowIso: string = new Date().toISOString()
  ): Promise<{
    accepted: number;
    rejected: Array<{ journeyId: string; reason: string }>;
    eventDispatched: boolean;
  }> {
    const candidates = targetJourneyId
      ? [await this.store.getJourney(targetJourneyId)].filter((j): j is Journey => j !== null)
      : await this.store.findJourneysByTrain(observation.trainNumber);

    let accepted = 0;
    const rejected: Array<{ journeyId: string; reason: string }> = [];

    for (const journey of candidates) {
      const check = shouldAcceptTelemetry(journey.telemetryHistory, observation);
      if (!check.accept) {
        rejected.push({ journeyId: journey.journeyId, reason: check.reason });
        const entry: DecisionLogEntry = {
          id: `dec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
          timestamp: nowIso,
          state: journey.alertState,
          action: 'PACKET_REJECTED',
          missProbability: journey.latestEvaluation?.missProbability ?? 0,
          expectedSlackMinutes: journey.latestEvaluation?.marginMinutes.expected ?? 0,
          stalenessMinutes: journey.latestEvaluation?.stalenessMinutes ?? 0,
          reason: check.reason,
        };
        journey.decisionHistory = [entry, ...(journey.decisionHistory ?? [])].slice(0, 20);
        await this.store.updateJourney(journey);
        continue;
      }
      accepted++;
    }

    if (accepted > 0) {
      await this.bus.publishTelemetryReceived({
        observation,
        journeyId: targetJourneyId,
        receivedAt: nowIso,
      });
    }

    return { accepted, rejected, eventDispatched: accepted > 0 };
  }

  async processTelemetryEvent(
    detail: TrainTelemetryEventDetail,
    nowIso: string = new Date().toISOString()
  ): Promise<Journey[]> {
    const { observation, journeyId } = detail;
    const journeys = journeyId
      ? [await this.store.getJourney(journeyId)].filter((j): j is Journey => j !== null)
      : await this.store.findJourneysByTrain(observation.trainNumber);

    const updated: Journey[] = [];

    for (const journey of journeys) {
      const check = shouldAcceptTelemetry(journey.telemetryHistory, observation);
      if (!check.accept) continue;

      if (observation.trainNumber === journey.leg1.trainNumber) {
        journey.leg1LatestTelemetry = observation;
      } else if (observation.trainNumber === journey.leg2.trainNumber) {
        journey.leg2LatestTelemetry = observation;
      }

      journey.telemetryHistory = [observation, ...journey.telemetryHistory].slice(0, 30);
      journey.updatedAt = nowIso;

      const evaluation = evaluateConnection(journey, nowIso);
      journey.alertState = evaluation.nextState;
      journey.latestEvaluation = evaluation;

      if (evaluation.shouldNotifySns) {
        await this.dispatchSnsAndRecord(journey, evaluation, nowIso);
      } else {
        this.recordDecision(journey, evaluation, nowIso);
      }

      await this.store.updateJourney(journey);
      updated.push(journey);
    }

    return updated;
  }

  async evaluateJourneyNow(
    journeyId: string,
    nowIso: string = new Date().toISOString()
  ): Promise<Journey | null> {
    const journey = await this.store.getJourney(journeyId);
    if (!journey) return null;

    const evaluation = evaluateConnection(journey, nowIso);
    journey.alertState = evaluation.nextState;
    journey.latestEvaluation = evaluation;
    journey.updatedAt = nowIso;

    if (evaluation.shouldNotifySns) {
      await this.dispatchSnsAndRecord(journey, evaluation, nowIso);
    } else {
      this.recordDecision(journey, evaluation, nowIso);
    }

    return this.store.updateJourney(journey);
  }

  async runWatchdogTick(nowIso: string = new Date().toISOString()): Promise<{
    evaluatedCount: number;
    alertsSent: number;
    journeys: Journey[];
  }> {
    const active = await this.store.listActiveJourneys();
    let alertsSent = 0;
    const updatedJourneys: Journey[] = [];

    for (const journey of active) {
      const evaluation = evaluateConnection(journey, nowIso);
      journey.alertState = evaluation.nextState;
      journey.latestEvaluation = evaluation;
      journey.updatedAt = nowIso;

      if (evaluation.shouldNotifySns) {
        await this.dispatchSnsAndRecord(journey, evaluation, nowIso);
        alertsSent++;
      } else {
        this.recordDecision(journey, evaluation, nowIso);
      }

      await this.store.updateJourney(journey);
      updatedJourneys.push(journey);
    }

    return {
      evaluatedCount: active.length,
      alertsSent,
      journeys: updatedJourneys,
    };
  }

  async simulateScenario(
    journeyId: string,
    scenario: DemoScenarioId,
    nowIso: string = new Date().toISOString()
  ): Promise<{ journey: Journey | null; note: string }> {
    const journey = await this.store.getJourney(journeyId);
    if (!journey) return { journey: null, note: 'Journey not found' };

    const seq = Date.now();
    switch (scenario) {
      case 'reset_baseline': {
        const nowMs = new Date(nowIso).getTime();
        journey.leg1.scheduledTime = new Date(nowMs + 45 * 60_000).toISOString();
        journey.leg2.scheduledTime = new Date(nowMs + 85 * 60_000).toISOString();
        journey.leg1.expectedPlatform = 4;
        journey.leg2.expectedPlatform = 5;
        journey.alertState = 'MONITORING';
        journey.lastAlertedAt = undefined;
        journey.leg2LatestTelemetry = undefined;
        const baselineObs: TelemetryObservation = {
          trainNumber: journey.leg1.trainNumber,
          observedAt: nowIso,
          reportedDelayMinutes: 5,
          delayVelocityMinPerHour: 0,
          fogSeverity: 'moderate',
          platform: 4,
          confidence: 0.92,
          source: 'ntes_feed',
          sequenceId: seq,
          note: 'Replay baseline: Train running +5m on same-island PF 4 -> PF 5',
        };
        journey.leg1LatestTelemetry = baselineObs;
        journey.telemetryHistory = [baselineObs];
        journey.decisionHistory = [];
        const evalRes = evaluateConnection(journey, nowIso);
        journey.alertState = evalRes.nextState;
        journey.latestEvaluation = evalRes;
        this.recordDecision(journey, evalRes, nowIso);
        await this.store.updateJourney(journey);
        return {
          journey,
          note: 'Reset journey to clean MONITORING baseline (+5m, same-island PF 4 -> PF 5).',
        };
      }

      case 'dense_fog_delay': {
        const obs: TelemetryObservation = {
          trainNumber: journey.leg1.trainNumber,
          observedAt: nowIso,
          reportedDelayMinutes: 34,
          delayVelocityMinPerHour: 18,
          fogSeverity: 'dense',
          platform: journey.leg1LatestTelemetry?.platform ?? journey.leg1.expectedPlatform ?? 4,
          confidence: 0.72,
          source: 'ntes_feed',
          sequenceId: seq,
          note: 'Scenario: Dense fog corridor delay spike (+34m)',
        };
        await this.ingestTelemetry(obs, journeyId, nowIso);
        return {
          journey: await this.store.getJourney(journeyId),
          note: 'Injected dense fog delay (+34 min, +18m/hr velocity) via EventBridge -> Evaluator -> SNS.',
        };
      }

      case 'telemetry_blackout_35m': {
        // Set Leg 1 last observation to 35 minutes ago with only 14m delay, then run Watchdog!
        const thirtyFiveMinAgo = new Date(new Date(nowIso).getTime() - 35 * 60_000).toISOString();
        const staleObs: TelemetryObservation = {
          trainNumber: journey.leg1.trainNumber,
          observedAt: thirtyFiveMinAgo,
          reportedDelayMinutes: 14,
          delayVelocityMinPerHour: 14,
          fogSeverity: 'severe',
          platform: journey.leg1LatestTelemetry?.platform ?? journey.leg1.expectedPlatform ?? 4,
          confidence: 0.55,
          source: 'crowd_probe',
          sequenceId: seq,
          note: 'Scenario: Last packet 35m ago before severe fog blackout',
        };
        journey.leg1LatestTelemetry = staleObs;
        journey.telemetryHistory = [staleObs, ...journey.telemetryHistory].slice(0, 30);
        await this.store.updateJourney(journey);
        const evaluated = await this.evaluateJourneyNow(journeyId, nowIso);
        return {
          journey: evaluated,
          note: 'Simulated 35-min telemetry blackout in severe fog; Watchdog widened uncertainty cone and projected drift.',
        };
      }

      case 'platform_swap_far': {
        const currentLeg2 = journey.leg2LatestTelemetry?.platform ?? journey.leg2.expectedPlatform ?? 5;
        const farPlatform = currentLeg2 <= 3 ? 10 : 1;
        const obs: TelemetryObservation = {
          trainNumber: journey.leg2.trainNumber,
          observedAt: nowIso,
          reportedDelayMinutes: journey.leg2LatestTelemetry?.reportedDelayMinutes ?? 0,
          fogSeverity: journey.leg1LatestTelemetry?.fogSeverity ?? 'dense',
          platform: farPlatform,
          confidence: 0.92,
          source: 'station_radar',
          sequenceId: seq,
          note: `Scenario: Leg 2 swapped to distant PF ${farPlatform} across Foot-Over-Bridge`,
        };
        await this.ingestTelemetry(obs, journeyId, nowIso);
        return {
          journey: await this.store.getJourney(journeyId),
          note: `Swapped Leg 2 to distant PF ${farPlatform}; platform-change buffer recalculated.`,
        };
      }

      case 'leg2_also_delayed': {
        const obs: TelemetryObservation = {
          trainNumber: journey.leg2.trainNumber,
          observedAt: nowIso,
          reportedDelayMinutes: 52,
          delayVelocityMinPerHour: 6,
          fogSeverity: 'dense',
          platform: journey.leg2LatestTelemetry?.platform ?? journey.leg2.expectedPlatform ?? 5,
          confidence: 0.88,
          source: 'ntes_feed',
          sequenceId: seq,
          note: 'Scenario: Leg 2 delayed by 52 min due to incoming rake fog delay',
        };
        await this.ingestTelemetry(obs, journeyId, nowIso);
        return {
          journey: await this.store.getJourney(journeyId),
          note: 'Leg 2 delayed +52 min; connection margin recovered!',
        };
      }

      case 'out_of_order_packet': {
        const twoHoursAgo = new Date(new Date(nowIso).getTime() - 120 * 60_000).toISOString();
        const stalePacket: TelemetryObservation = {
          trainNumber: journey.leg1.trainNumber,
          observedAt: twoHoursAgo,
          reportedDelayMinutes: 2,
          fogSeverity: 'clear',
          platform: 4,
          confidence: 0.6,
          source: 'crowd_probe',
          sequenceId: seq,
          note: 'Delayed old packet from 2h ago',
        };
        const res = await this.ingestTelemetry(stalePacket, journeyId, nowIso);
        const latest = await this.store.getJourney(journeyId);
        return {
          journey: latest,
          note:
            res.rejected.length > 0
              ? `Out-of-order packet rejected cleanly: ${res.rejected[0].reason}`
              : 'Packet processed (no newer packet existed yet).',
        };
      }
    }
  }

  getMetadata() {
    return {
      stations: Object.values(STATIONS),
      trains: TRAIN_SERVICES,
    };
  }

  private recordDecision(
    journey: Journey,
    evaluation: RiskEvaluation,
    nowIso: string,
    overrideAction?: DecisionLogEntry['action']
  ): void {
    const isSuppressed =
      !evaluation.shouldNotifySns &&
      (evaluation.nextState === 'AT_RISK' || evaluation.nextState === 'WATCH') &&
      evaluation.notificationReason.toLowerCase().includes('suppress');

    const entry: DecisionLogEntry = {
      id: `dec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: nowIso,
      state: evaluation.nextState,
      action: overrideAction ?? (isSuppressed ? 'SUPPRESSED_COOLDOWN' : 'EVALUATED'),
      missProbability: evaluation.missProbability,
      expectedSlackMinutes: evaluation.marginMinutes.expected,
      stalenessMinutes: evaluation.stalenessMinutes,
      reason: evaluation.notificationReason,
    };
    journey.decisionHistory = [entry, ...(journey.decisionHistory ?? [])].slice(0, 20);
  }

  private async dispatchSnsAndRecord(
    journey: Journey,
    evaluation: RiskEvaluation,
    nowIso: string
  ): Promise<void> {
    const dispatch = await this.notifier.sendConnectionAlert(journey, evaluation);
    journey.lastAlertedAt = nowIso;
    const entry: AlertAuditEntry = {
      id: `alt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: nowIso,
      previousState: evaluation.previousState,
      newState: evaluation.nextState,
      channel: dispatch.channel,
      reason: evaluation.notificationReason,
      missProbability: evaluation.missProbability,
      recommendedTrainNumber: evaluation.recommendedAlternatives[0]?.trainNumber,
      delivered: dispatch.delivered,
      formattedMessage: dispatch.formattedMessage,
    };
    journey.alertHistory = [entry, ...journey.alertHistory].slice(0, 25);
    this.recordDecision(journey, evaluation, nowIso, 'SNS_SENT');
  }
}
