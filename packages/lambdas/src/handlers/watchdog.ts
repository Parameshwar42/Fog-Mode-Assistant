import type { ScheduledEvent } from 'aws-lambda';
import { getService } from '../runtime.js';

export async function handler(_event: ScheduledEvent): Promise<{
  evaluatedCount: number;
  alertsSent: number;
}> {
  const { service } = getService();
  const result = await service.runWatchdogTick();
  console.log(
    `[Watchdog] Evaluated ${result.evaluatedCount} active journey(s), sent ${result.alertsSent} SNS alert(s).`
  );
  return {
    evaluatedCount: result.evaluatedCount,
    alertsSent: result.alertsSent,
  };
}
