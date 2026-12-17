import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
import { TelemetryObservation } from '@fogmod/core';

export interface TrainTelemetryEventDetail {
  observation: TelemetryObservation;
  journeyId?: string;
  receivedAt: string;
}

export interface EventBusPublisher {
  publishTelemetryReceived(detail: TrainTelemetryEventDetail): Promise<void>;
}

export class AwsEventBridgePublisher implements EventBusPublisher {
  private readonly client: EventBridgeClient;
  private readonly eventBusName: string;

  constructor(eventBusName: string, client?: EventBridgeClient) {
    this.eventBusName = eventBusName;
    this.client = client ?? new EventBridgeClient({});
  }

  async publishTelemetryReceived(detail: TrainTelemetryEventDetail): Promise<void> {
    await this.client.send(
      new PutEventsCommand({
        Entries: [
          {
            EventBusName: this.eventBusName,
            Source: 'fogmod.telemetry',
            DetailType: 'TrainTelemetryReceived',
            Detail: JSON.stringify(detail),
          },
        ],
      })
    );
  }
}

export class LocalEventBridgePublisher implements EventBusPublisher {
  private readonly onEvent: (detail: TrainTelemetryEventDetail) => Promise<void>;

  constructor(onEvent: (detail: TrainTelemetryEventDetail) => Promise<void>) {
    this.onEvent = onEvent;
  }

  async publishTelemetryReceived(detail: TrainTelemetryEventDetail): Promise<void> {
    await this.onEvent(detail);
  }
}
