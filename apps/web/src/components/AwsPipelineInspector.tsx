import { formatIstTime, type Journey } from '@fogmod/core';
import { Bell, Cpu, ShieldAlert } from 'lucide-react';

interface AwsPipelineInspectorProps {
  journey: Journey;
  backendMode: 'aws' | 'local' | 'offline';
}

function buildSnsPreview(journey: Journey): { subject: string; body: string } {
  const latestWithMessage = journey.alertHistory.find((a) => a.formattedMessage);
  if (latestWithMessage?.formattedMessage) {
    return {
      subject: `[Fog Mode: ${latestWithMessage.newState}] ${journey.leg1.trainNumber} -> ${journey.leg2.trainNumber} at ${journey.transferStation}`,
      body: latestWithMessage.formattedMessage,
    };
  }

  const ev = journey.latestEvaluation;
  if (!ev) {
    return {
      subject: `[Fog Mode] ${journey.leg1.trainNumber} -> ${journey.leg2.trainNumber}`,
      body: 'Awaiting evaluation...',
    };
  }

  const alts = ev.recommendedAlternatives
    .slice(0, 3)
    .map(
      (alt, idx) =>
        `${idx + 1}. ${alt.trainNumber} ${alt.trainName} | Est Dep ${formatIstTime(alt.estimatedDeparture)} | PF ${alt.platform} | Buffer +${alt.bufferAfterExpectedMinutes} min (${alt.feasibility})`
    )
    .join('\n');

  return {
    subject: `[Fog Mode: ${ev.nextState}] ${journey.leg1.trainNumber} -> ${journey.leg2.trainNumber} at ${journey.transferStation}`,
    body: [
      `Fog Mode Connection Alert for ${journey.passengerName}`,
      `Route: ${journey.leg1.fromStation} -> ${journey.transferStation} -> ${journey.leg2.toStation}`,
      `Status: ${ev.previousState} -> ${ev.nextState} (${ev.notificationType})`,
      `Miss Risk: ${Math.round(ev.missProbability * 100)}%`,
      `Reason: ${ev.notificationReason}`,
      ``,
      `Leg 1 (${journey.leg1.trainNumber}): Reported delay ${ev.arrivalEstimate.reportedDelayMinutes}m + Fog drift ${ev.arrivalEstimate.projectedDriftMinutes}m (±${ev.arrivalEstimate.uncertaintyMinutes}m uncertainty; feed ${ev.stalenessMinutes}m old)`,
      `Transfer at ${journey.transferStation}: PF ${ev.transferEstimate.breakdown.leg1Platform ?? '?'} -> PF ${ev.transferEstimate.breakdown.leg2Platform ?? '?'} = ${ev.transferEstimate.expectedMinutes}m expected (${ev.transferEstimate.p90Minutes}m p90)`,
      `Margin: Expected ${ev.marginMinutes.expected}m | Worst-case ${ev.marginMinutes.pessimistic}m`,
      ``,
      alts ? `Next Viable Onward Services:\n${alts}` : `No immediate onward services found.`,
    ].join('\n'),
  };
}

export function AwsPipelineInspector({ journey, backendMode }: AwsPipelineInspectorProps) {
  const preview = buildSnsPreview(journey);
  const decisions = journey.decisionHistory ?? [];

  return (
    <div className="split-2" style={{ marginTop: 16 }}>
      <div className="card">
        <div className="card-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Cpu size={16} /> AWS Pipeline &amp; Anti-Spam Decision Log
          </span>
          <span className="tag">
            {backendMode === 'aws' ? 'EventBridge → Lambda → DynamoDB' : 'Local Emulator'}
          </span>
        </div>

        <div className="pipeline-flow">
          <span>API Gateway</span>
          <span>→</span>
          <span>Ingestor</span>
          <span>→</span>
          <span>EventBridge</span>
          <span>→</span>
          <span>Evaluator + 1m Watchdog</span>
          <span>→</span>
          <span>DynamoDB &amp; SNS</span>
        </div>

        {decisions.length === 0 ? (
          <p className="muted">
            Trigger a scenario or telemetry ping to inspect live hysteresis, packet rejection, and cooldown suppression logs.
          </p>
        ) : (
          <div className="log-list">
            {decisions.slice(0, 7).map((d) => (
              <div className="log-row" key={d.id}>
                <div className="alt-row-top">
                  <strong>
                    {d.action === 'SNS_SENT'
                      ? 'SNS Dispatched'
                      : d.action === 'SUPPRESSED_COOLDOWN'
                        ? 'Spam Suppressed (Hysteresis)'
                        : d.action === 'PACKET_REJECTED'
                          ? 'Out-of-Order Packet Rejected'
                          : 'Evaluated'}
                  </strong>
                  <span
                    className={`pill ${
                      d.action === 'SNS_SENT'
                        ? 'pill-AT_RISK'
                        : d.action === 'SUPPRESSED_COOLDOWN' || d.action === 'PACKET_REJECTED'
                          ? 'pill-WATCH'
                          : 'pill-MONITORING'
                    }`}
                  >
                    {d.action}
                  </span>
                </div>
                <div className="muted" style={{ marginTop: 4 }}>
                  {d.reason}
                </div>
                <div className="muted" style={{ marginTop: 2, fontSize: '0.73rem' }}>
                  {formatIstTime(d.timestamp)} • State {d.state} • Slack {d.expectedSlackMinutes}m • Feed age {d.stalenessMinutes}m
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Bell size={16} /> Amazon SNS Alert Payload Preview
          </span>
          <span className="tag">
            {journey.alertHistory.length > 0 ? 'Dispatched to Gmail' : 'Preview (Standby)'}
          </span>
        </div>

        <div className="sns-box">
          <div className="sns-subject">
            <ShieldAlert size={14} />
            <strong>{preview.subject}</strong>
          </div>
          <pre className="sns-body">{preview.body}</pre>
        </div>
      </div>
    </div>
  );
}
