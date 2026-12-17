import type { EventBridgeEvent } from 'aws-lambda';
import { TrainTelemetryEventDetail } from '../bus.js';
import { getService } from '../runtime.js';

export async function handler(
  event: EventBridgeEvent<'TrainTelemetryReceived', TrainTelemetryEventDetail>
): Promise<{ processed: number }> {
  const { service } = getService();
  const updated = await service.processTelemetryEvent(event.detail);
  console.log(
    `[Evaluator] Processed ${event.detail.observation.trainNumber}, updated ${updated.length} journey(s).`
  );
  return { processed: updated.length };
}
