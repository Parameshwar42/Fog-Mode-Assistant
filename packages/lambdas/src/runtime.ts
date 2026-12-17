import { Journey, evaluateConnection } from '@fogmod/core';
import {
  AwsEventBridgePublisher,
  EventBusPublisher,
  LocalEventBridgePublisher,
  TrainTelemetryEventDetail,
} from './bus.js';
import {
  AlertNotifier,
  AwsSnsAlertNotifier,
  LocalSnsSimulatorNotifier,
} from './notifier.js';
import { FogModeService } from './services/fogmod-service.js';
import { DynamoDbJourneyStore, InMemoryJourneyStore, JourneyStore } from './store.js';

function buildSeedJourneys(): Journey[] {
  const now = Date.now();
  const leg1Scheduled = new Date(now + 42 * 60_000).toISOString(); // arrives in 42m
  const leg2Scheduled = new Date(now + 78 * 60_000).toISOString(); // departs in 78m (36m layover)
  const twentyMinAgo = new Date(now - 20 * 60_000).toISOString();

  const sample: Journey = {
    journeyId: 'demo-cnb-winter',
    passengerName: 'Parameshwar',
    transferStation: 'CNB',
    mobilityProfile: 'heavy_luggage',
    leg1: {
      trainNumber: '12004',
      trainName: 'Lucknow Swarna Shatabdi',
      fromStation: 'NDLS',
      toStation: 'CNB',
      scheduledTime: leg1Scheduled,
      expectedPlatform: 4,
    },
    leg2: {
      trainNumber: '14114',
      trainName: 'Link / Sangam Express',
      fromStation: 'CNB',
      toStation: 'PRYJ',
      scheduledTime: leg2Scheduled,
      expectedPlatform: 9,
    },
    alertState: 'MONITORING',
    createdAt: new Date(now - 90 * 60_000).toISOString(),
    updatedAt: twentyMinAgo,
    leg1LatestTelemetry: {
      trainNumber: '12004',
      observedAt: twentyMinAgo,
      reportedDelayMinutes: 16,
      delayVelocityMinPerHour: 10,
      fogSeverity: 'dense',
      platform: 4,
      confidence: 0.78,
      source: 'ntes_feed',
      sequenceId: 1001,
      note: 'Last NTES ping before entering dense fog stretch near Etawah',
    },
    telemetryHistory: [
      {
        trainNumber: '12004',
        observedAt: twentyMinAgo,
        reportedDelayMinutes: 16,
        delayVelocityMinPerHour: 10,
        fogSeverity: 'dense',
        platform: 4,
        confidence: 0.78,
        source: 'ntes_feed',
        sequenceId: 1001,
        note: 'Last NTES ping before entering dense fog stretch near Etawah',
      },
    ],
    alertHistory: [],
  };

  sample.latestEvaluation = evaluateConnection(sample, new Date(now).toISOString());
  sample.alertState = sample.latestEvaluation.nextState;

  return [sample];
}

let cachedLocalRuntime: {
  store: JourneyStore;
  bus: EventBusPublisher;
  notifier: AlertNotifier;
  service: FogModeService;
} | null = null;

export function getService(): {
  store: JourneyStore;
  bus: EventBusPublisher;
  notifier: AlertNotifier;
  service: FogModeService;
  mode: 'aws' | 'local';
} {
  const tableName = process.env.TABLE_NAME;
  const eventBusName = process.env.EVENT_BUS_NAME;
  const snsTopicArn = process.env.SNS_TOPIC_ARN;

  if (tableName && eventBusName && snsTopicArn) {
    const store = new DynamoDbJourneyStore(tableName);
    const bus = new AwsEventBridgePublisher(eventBusName);
    const notifier = new AwsSnsAlertNotifier(snsTopicArn);
    const service = new FogModeService(store, bus, notifier);
    return { store, bus, notifier, service, mode: 'aws' };
  }

  if (!cachedLocalRuntime) {
    const store = new InMemoryJourneyStore(buildSeedJourneys());
    const notifier = new LocalSnsSimulatorNotifier();
    let serviceRef: FogModeService;
    const bus = new LocalEventBridgePublisher(async (detail: TrainTelemetryEventDetail) => {
      await serviceRef.processTelemetryEvent(detail);
    });
    serviceRef = new FogModeService(store, bus, notifier);
    cachedLocalRuntime = { store, bus, notifier, service: serviceRef };
  }

  return { ...cachedLocalRuntime, mode: 'local' };
}
