import { useState } from 'react';
import type { FogSeverity, Journey, TelemetryObservation } from '@fogmod/core';
import {
  AlertTriangle,
  Bell,
  CloudFog,
  Footprints,
  Radio,
  RefreshCw,
  ShieldCheck,
  Shuffle,
  TrainFront,
} from 'lucide-react';
import type { DemoScenarioId } from '../api';

interface RiskCockpitProps {
  journey: Journey;
  busy: boolean;
  onSimulate: (scenario: DemoScenarioId) => Promise<void>;
  onSendTelemetry: (obs: TelemetryObservation) => Promise<void>;
  onEvaluateNow: () => Promise<void>;
}

function fmtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function RiskCockpit({
  journey,
  busy,
  onSimulate,
  onSendTelemetry,
  onEvaluateNow,
}: RiskCockpitProps) {
  const ev = journey.latestEvaluation;
  const [customTrain, setCustomTrain] = useState<'leg1' | 'leg2'>('leg1');
  const [customDelay, setCustomDelay] = useState(25);
  const [customFog, setCustomFog] = useState<FogSeverity>('dense');
  const [customPf, setCustomPf] = useState('4');
  const [customConf, setCustomConf] = useState(0.75);

  if (!ev) {
    return (
      <div className="card">
        <p className="muted">No evaluation snapshot yet. Click Evaluate Now.</p>
      </div>
    );
  }

  const missPct = Math.round(ev.missProbability * 100);

  async function submitManualTelemetry(e: React.FormEvent) {
    e.preventDefault();
    const trainNumber =
      customTrain === 'leg1' ? journey.leg1.trainNumber : journey.leg2.trainNumber;
    await onSendTelemetry({
      trainNumber,
      observedAt: new Date().toISOString(),
      reportedDelayMinutes: customDelay,
      delayVelocityMinPerHour: customDelay > 20 ? 12 : 0,
      fogSeverity: customFog,
      platform: customPf ? Number(customPf) : null,
      confidence: customConf,
      source: 'ntes_feed',
      sequenceId: Date.now(),
      note: 'Manual telemetry ping from dashboard',
    });
  }

  return (
    <div>
      {/* Hero Banner */}
      <div className={`hero-banner state-${ev.nextState}`}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className={`pill pill-${ev.nextState}`}>{ev.nextState}</span>
            <span className="tag">
              {journey.leg1.fromStation} → {journey.transferStation} → {journey.leg2.toStation}
            </span>
            <span className="tag">
              {journey.mobilityProfile.replace('_', ' ')}
            </span>
          </div>
          <h2 style={{ margin: '10px 0 4px', fontSize: '1.2rem' }}>
            {journey.leg1.trainNumber} {journey.leg1.trainName} ➔ {journey.leg2.trainNumber}{' '}
            {journey.leg2.trainName}
          </h2>
          <p className="muted" style={{ margin: 0 }}>
            {ev.notificationReason}
          </p>
        </div>

        <div className="prob-box">
          <div className="muted" style={{ fontSize: '0.75rem' }}>
            Connection Miss Risk
          </div>
          <div className="prob-value">{missPct}%</div>
          <button
            className="btn"
            style={{ marginTop: 8 }}
            onClick={onEvaluateNow}
            disabled={busy}
          >
            <RefreshCw size={14} /> Re-evaluate Now
          </button>
        </div>
      </div>

      {/* 4 Core KPIs */}
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-label">Expected Margin</div>
          <div className="metric-val">{ev.marginMinutes.expected} min</div>
          <div className="metric-sub">
            Worst-case: {ev.marginMinutes.pessimistic} min • Best: {ev.marginMinutes.optimistic} min
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Platform Transfer ({journey.transferStation})</div>
          <div className="metric-val">
            {ev.transferEstimate.expectedMinutes} min
          </div>
          <div className="metric-sub">
            PF {ev.transferEstimate.breakdown.leg1Platform ?? '?'} → PF{' '}
            {ev.transferEstimate.breakdown.leg2Platform ?? '?'} (p90: {ev.transferEstimate.p90Minutes}m)
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Telemetry Staleness</div>
          <div className="metric-val">
            {ev.stalenessMinutes} min {ev.isTelemetryStale ? '⚠️' : ''}
          </div>
          <div className="metric-sub">
            Fog drift +{ev.arrivalEstimate.projectedDriftMinutes}m • Cone ±
            {ev.arrivalEstimate.uncertaintyMinutes}m
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-label">SNS Dispatch Status</div>
          <div className="metric-val">{ev.notificationType.replace(/_/g, ' ')}</div>
          <div className="metric-sub">
            Total alerts sent: {journey.alertHistory.length}
          </div>
        </div>
      </div>

      {/* Uncertainty Cone & Transfer Timeline */}
      <div className="timeline-track">
        <div className="card-title" style={{ marginBottom: 6 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <CloudFog size={16} /> Patchy Arrival Uncertainty &amp; Platform Transfer Window
          </span>
          <span className="tag">Fog: {ev.fogSeverity.toUpperCase()}</span>
        </div>

        <div className="cone-bar">
          <div className="cone-step">
            <small>Scheduled Leg 1 Arrival</small>
            <strong>{fmtTime(ev.arrivalEstimate.scheduled)}</strong>
            <small>Reported delay: +{ev.arrivalEstimate.reportedDelayMinutes}m</small>
          </div>
          <div className="cone-step">
            <small>Expected Arrival (+Drift)</small>
            <strong>{fmtTime(ev.arrivalEstimate.expected)}</strong>
            <small>Worst-case: {fmtTime(ev.arrivalEstimate.pessimistic)}</small>
          </div>
          <div className="cone-step">
            <small>Platform Change Window</small>
            <strong>
              {ev.transferEstimate.minMinutes}–{ev.transferEstimate.p90Minutes} min
            </strong>
            <small>
              {ev.transferEstimate.breakdown.samePlatform
                ? 'Same platform'
                : ev.transferEstimate.breakdown.sameIsland
                  ? 'Same island (no FOB)'
                  : ev.transferEstimate.breakdown.platformUnknown
                    ? 'Platform unknown buffer'
                    : `FOB crossing (${ev.transferEstimate.breakdown.platformGap} PF gap)`}
            </small>
          </div>
          <div className="cone-step">
            <small>Leg 2 Est. Departure</small>
            <strong>{fmtTime(ev.leg2Estimate.estimatedDeparture)}</strong>
            <small>Leg 2 delay: +{ev.leg2Estimate.reportedDelayMinutes}m</small>
          </div>
        </div>

        <ul style={{ margin: '12px 0 0', paddingLeft: 18, color: 'var(--muted)', fontSize: '0.8rem' }}>
          {ev.factors.map((f, i) => (
            <li key={i} style={{ marginBottom: 3 }}>
              {f}
            </li>
          ))}
        </ul>
      </div>

      {/* Interactive Fog Mode Scenario Simulator */}
      <div className="card">
        <div className="card-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Radio size={16} /> Fog Mode Live Scenario Simulator (EventBridge → Lambda → DynamoDB → SNS)
          </span>
        </div>

        <div className="scenario-bar" style={{ marginBottom: 14 }}>
          <button
            className="btn btn-danger"
            disabled={busy}
            onClick={() => onSimulate('dense_fog_delay')}
          >
            <AlertTriangle size={14} /> Dense Fog Delay (+34m)
          </button>
          <button
            className="btn btn-warn"
            disabled={busy}
            onClick={() => onSimulate('telemetry_blackout_35m')}
          >
            <CloudFog size={14} /> 35m Telemetry Blackout
          </button>
          <button
            className="btn btn-warn"
            disabled={busy}
            onClick={() => onSimulate('platform_swap_far')}
          >
            <Shuffle size={14} /> Swap Leg 2 to Distant PF
          </button>
          <button
            className="btn btn-safe"
            disabled={busy}
            onClick={() => onSimulate('leg2_also_delayed')}
          >
            <ShieldCheck size={14} /> Leg 2 Also Delayed (+52m)
          </button>
          <button
            className="btn"
            disabled={busy}
            onClick={() => onSimulate('out_of_order_packet')}
          >
            Send Stale Out-of-Order Packet
          </button>
        </div>

        {/* Custom Telemetry Injector */}
        <form
          onSubmit={submitManualTelemetry}
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            alignItems: 'flex-end',
            paddingTop: 12,
            borderTop: '1px solid var(--border)',
          }}
        >
          <label className="field" style={{ minWidth: 110 }}>
            Train
            <select
              value={customTrain}
              onChange={(e) => setCustomTrain(e.target.value as 'leg1' | 'leg2')}
            >
              <option value="leg1">Leg 1 ({journey.leg1.trainNumber})</option>
              <option value="leg2">Leg 2 ({journey.leg2.trainNumber})</option>
            </select>
          </label>
          <label className="field" style={{ width: 100 }}>
            Delay (min)
            <input
              type="number"
              min={0}
              max={300}
              value={customDelay}
              onChange={(e) => setCustomDelay(Number(e.target.value))}
            />
          </label>
          <label className="field" style={{ width: 120 }}>
            Fog Level
            <select
              value={customFog}
              onChange={(e) => setCustomFog(e.target.value as FogSeverity)}
            >
              <option value="clear">Clear</option>
              <option value="moderate">Moderate</option>
              <option value="dense">Dense</option>
              <option value="severe">Severe</option>
            </select>
          </label>
          <label className="field" style={{ width: 90 }}>
            Platform
            <input
              type="number"
              min={1}
              max={20}
              value={customPf}
              onChange={(e) => setCustomPf(e.target.value)}
            />
          </label>
          <label className="field" style={{ width: 105 }}>
            Confidence
            <input
              type="number"
              step="0.05"
              min={0.1}
              max={1}
              value={customConf}
              onChange={(e) => setCustomConf(Number(e.target.value))}
            />
          </label>
          <button className="btn btn-primary" type="submit" disabled={busy}>
            Ingest Telemetry Ping
          </button>
        </form>
      </div>

      {/* Next Services + Transfer Breakdown */}
      <div className="split-2" style={{ marginTop: 16 }}>
        <div className="card">
          <div className="card-title">
            <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <TrainFront size={16} /> Next Viable Services ({journey.transferStation} →{' '}
              {journey.leg2.toStation})
            </span>
          </div>
          {ev.recommendedAlternatives.length === 0 ? (
            <p className="muted">
              No onward services found within the next 12 hours for this corridor pair.
            </p>
          ) : (
            <div className="alt-list">
              {ev.recommendedAlternatives.map((alt) => (
                <div className="alt-row" key={`${alt.trainNumber}-${alt.scheduledDeparture}`}>
                  <div className="alt-row-top">
                    <strong>
                      {alt.trainNumber} {alt.trainName}
                    </strong>
                    <span className={`pill pill-${alt.feasibility}`}>{alt.feasibility}</span>
                  </div>
                  <div className="muted" style={{ marginTop: 4 }}>
                    Est Dep {fmtTime(alt.estimatedDeparture)} (PF {alt.platform}) • Buffer: +
                    {alt.bufferAfterExpectedMinutes} min (worst-case {alt.bufferAfterPessimisticMinutes}m)
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-title">
            <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Footprints size={16} /> Platform-Change Model Breakdown
            </span>
          </div>
          <div className="log-list">
            <div className="log-row">
              <strong>Base walk + platform gap:</strong>{' '}
              {ev.transferEstimate.breakdown.baseWalkMinutes} min
            </div>
            <div className="log-row">
              <strong>Foot-Over-Bridge / Subway penalty:</strong>{' '}
              {ev.transferEstimate.breakdown.bridgePenaltyMinutes} min
            </div>
            <div className="log-row">
              <strong>Mobility multiplier ({journey.mobilityProfile}):</strong>{' '}
              {ev.transferEstimate.breakdown.mobilityMultiplier}x
            </div>
            <div className="log-row">
              <strong>Winter fog platform crowding penalty:</strong> +
              {ev.transferEstimate.breakdown.fogCrowdPenaltyMinutes} min
            </div>
          </div>
        </div>
      </div>

      {/* SNS Audit Log & Telemetry History */}
      <div className="split-2" style={{ marginTop: 16 }}>
        <div className="card">
          <div className="card-title">
            <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Bell size={16} /> SNS Alert Dispatch Log (Hysteresis &amp; Anti-Spam)
            </span>
          </div>
          {journey.alertHistory.length === 0 ? (
            <p className="muted">
              No SNS alerts fired yet. Trigger a fog delay or telemetry blackout above to test alert dispatch.
            </p>
          ) : (
            <div className="log-list">
              {journey.alertHistory.map((a) => (
                <div className="log-row" key={a.id}>
                  <div className="alt-row-top">
                    <strong>
                      {a.previousState} → {a.newState}
                    </strong>
                    <span className="tag">{a.channel}</span>
                  </div>
                  <div className="muted" style={{ marginTop: 4 }}>
                    {a.reason}
                  </div>
                  <div className="muted" style={{ marginTop: 2, fontSize: '0.73rem' }}>
                    {fmtTime(a.timestamp)} • Risk {Math.round(a.missProbability * 100)}%
                    {a.recommendedTrainNumber ? ` • Suggested #${a.recommendedTrainNumber}` : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-title">
            <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Radio size={16} /> Recent Telemetry Packets
            </span>
          </div>
          {journey.telemetryHistory.length === 0 ? (
            <p className="muted">No telemetry packets received yet.</p>
          ) : (
            <div className="log-list">
              {journey.telemetryHistory.slice(0, 6).map((t, idx) => (
                <div className="log-row" key={`${t.observedAt}-${idx}`}>
                  <div className="alt-row-top">
                    <strong>
                      Train {t.trainNumber} • +{t.reportedDelayMinutes}m delay
                    </strong>
                    <span className="tag">{t.source}</span>
                  </div>
                  <div className="muted" style={{ marginTop: 3 }}>
                    Observed {fmtTime(t.observedAt)} • Fog: {t.fogSeverity} • PF:{' '}
                    {t.platform ?? '?'} • Conf {Math.round((t.confidence ?? 0.8) * 100)}%
                  </div>
                  {t.note && (
                    <div className="muted" style={{ marginTop: 2, fontSize: '0.73rem' }}>
                      {t.note}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
