import { PublishCommand, SNSClient } from '@aws-sdk/client-sns';
import { Journey, RiskEvaluation, formatIstTime } from '@fogmod/core';

export interface AlertDispatchResult {
  delivered: boolean;
  channel: 'SNS' | 'INTERNAL';
  messageId?: string;
  formattedMessage: string;
}

export interface AlertNotifier {
  sendConnectionAlert(
    journey: Journey,
    evaluation: RiskEvaluation
  ): Promise<AlertDispatchResult>;
}

export function formatSnsMessage(journey: Journey, evaluation: RiskEvaluation): {
  subject: string;
  body: string;
} {
  const subject = `[Fog Mode: ${evaluation.nextState}] ${journey.leg1.trainNumber} -> ${journey.leg2.trainNumber} at ${journey.transferStation}`;
  const alts = evaluation.recommendedAlternatives
    .slice(0, 3)
    .map(
      (alt, idx) =>
        `${idx + 1}. ${alt.trainNumber} ${alt.trainName} | Est Dep ${formatIstTime(alt.estimatedDeparture)} | PF ${alt.platform} | Buffer +${alt.bufferAfterExpectedMinutes} min (${alt.feasibility})`
    )
    .join('\n');

  const body = [
    `Fog Mode Connection Alert for ${journey.passengerName}`,
    `Route: ${journey.leg1.fromStation} -> ${journey.transferStation} -> ${journey.leg2.toStation}`,
    `Status: ${evaluation.previousState} -> ${evaluation.nextState} (${evaluation.notificationType})`,
    `Miss Risk: ${Math.round(evaluation.missProbability * 100)}%`,
    `Reason: ${evaluation.notificationReason}`,
    ``,
    `Leg 1 (${journey.leg1.trainNumber}): Reported delay ${evaluation.arrivalEstimate.reportedDelayMinutes}m + Fog drift ${evaluation.arrivalEstimate.projectedDriftMinutes}m (±${evaluation.arrivalEstimate.uncertaintyMinutes}m uncertainty; feed ${evaluation.stalenessMinutes}m old)`,
    `Transfer at ${journey.transferStation}: PF ${evaluation.transferEstimate.breakdown.leg1Platform ?? '?'} -> PF ${evaluation.transferEstimate.breakdown.leg2Platform ?? '?'} = ${evaluation.transferEstimate.expectedMinutes}m expected (${evaluation.transferEstimate.p90Minutes}m p90)`,
    `Margin: Expected ${evaluation.marginMinutes.expected}m | Worst-case ${evaluation.marginMinutes.pessimistic}m`,
    ``,
    alts ? `Next Viable Onward Services:\n${alts}` : `No immediate onward services found in corridor window.`,
  ].join('\n');

  return { subject: subject.slice(0, 100), body };
}

export class AwsSnsAlertNotifier implements AlertNotifier {
  private readonly client: SNSClient;
  private readonly topicArn: string;

  constructor(topicArn: string, client?: SNSClient) {
    this.topicArn = topicArn;
    this.client = client ?? new SNSClient({});
  }

  async sendConnectionAlert(
    journey: Journey,
    evaluation: RiskEvaluation
  ): Promise<AlertDispatchResult> {
    const { subject, body } = formatSnsMessage(journey, evaluation);
    const res = await this.client.send(
      new PublishCommand({
        TopicArn: this.topicArn,
        Subject: subject,
        Message: body,
        MessageAttributes: {
          journeyId: { DataType: 'String', StringValue: journey.journeyId },
          alertState: { DataType: 'String', StringValue: evaluation.nextState },
          transferStation: { DataType: 'String', StringValue: journey.transferStation },
        },
      })
    );

    return {
      delivered: true,
      channel: 'SNS',
      messageId: res.MessageId,
      formattedMessage: body,
    };
  }
}

export class LocalSnsSimulatorNotifier implements AlertNotifier {
  async sendConnectionAlert(
    journey: Journey,
    evaluation: RiskEvaluation
  ): Promise<AlertDispatchResult> {
    const { subject, body } = formatSnsMessage(journey, evaluation);
    console.log(`[SNS-SIMULATED] ${subject}\n${body}\n---`);
    return {
      delivered: true,
      channel: 'SNS',
      messageId: `sim-${Date.now()}`,
      formattedMessage: body,
    };
  }
}
