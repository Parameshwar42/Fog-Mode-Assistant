import { useEffect, useRef, useState } from 'react';
import {
  formatIstTime,
  type FogSeverity,
  type Journey,
  type TelemetryObservation,
} from '@fogmod/core';
import {
  AlertTriangle,
  CloudFog,
  Play,
  Radio,
  RefreshCw,
  ShieldCheck,
  Shuffle,
  Square,
  TrainFront,
} from 'lucide-react';
import type { DemoScenarioId } from '../api';
import { AwsPipelineInspector } from './AwsPipelineInspector';
import { PlatformTransferMap } from './PlatformTransferMap';
import { UncertaintyTimeline } from './UncertaintyTimeline';

interface RiskCockpitProps {
  journey: Journey;
  backendMode: 'aws' | 'local' | 'offline';
  busy: boolean;
  onSimulate: (scenario: DemoScenarioId) => Promise<void>;
  onSendTelemetry: (obs: TelemetryObservation) => Promise<void>;
  onEvaluateNow: () => Promise<void>;
}

const REPLAY_STEPS: Array<{
  label: string;
  scenario: DemoScenarioId;
  caption: string;
}> = [
  {
    label: '1. Clean Baseline',
    scenario: 'reset_baseline',
    caption: 'Same-island PF 4 -> PF 5, +5m minor delay (MONITORING)',
  },
  {
    label: '2. 35m Fog Blackout',
    scenario: 'telemetry_blackout_35m',
    caption: 'Feed goes silent in severe fog -> uncertainty cone widens -> WATCH heads-up',
  },
  {
    label: '3. Stale Old Packet',
    scenario: 'out_of_order_packet',
    caption: 'Old packet from 2h ago rejected cleanly without regressing state',
  },
  {
    label: '4. Distant PF Swap',
    scenario: 'platform_swap_far',
    caption: 'Leg 2 moves across Foot-Over-Bridge -> transfer time jumps',
  },
  {
    label: '5. Dense Fog Spike',
    scenario: 'dense_fog_delay',
    caption: '+34m fog delay -> AT_RISK + Amazon SNS email + Next Trains!',
  },
];

export function RiskCockpit({
  journey,
  backendMode,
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

  const [replayIndex, setReplayIndex] = useState<number | null>(null);
  const replayTimerRef = useRef<number | null>(null);
  const simulateRef = useRef(onSimulate);
  simulateRef.current = onSimulate;

  useEffect(() => {
    return () => {
      if (replayTimerRef.current !== null) {
        window.clearTimeout(replayTimerRef.current);
      }
    };
  }, []);

  function stopReplay() {
    if (replayTimerRef.current !== null) {
      window.clearTimeout(replayTimerRef.current);
      replayTimerRef.current = null;
    }
    setReplayIndex(null);
  }

  async function runReplayStep(idx: number) {
    if (idx >= REPLAY_STEPS.length) {
      setReplayIndex(null);
      return;
    }
    setReplayIndex(idx);
    await simulateRef.current(REPLAY_STEPS[idx].scenario);
    replayTimerRef.current = window.setTimeout(() => {
      void runReplayStep(idx + 1);
    }, 5500);
  }

  function startReplay() {
    stopReplay();
    void runReplayStep(0);
  }

  if (!ev) {
    return (
      <div className="card">
        <p className="muted">No evaluation snapshot yet. Click Re-evaluate Now.</p>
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
            <span className="tag">{journey.mobilityProfile.replace('_', ' ')}</span>
            <span className="tag">Fog: {ev.fogSeverity.toUpperCase()}</span>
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
          <div style={{ display: 'flex', gap: 8, marginTop: 8, justifyContent: 'flex-end' }}>
            {replayIndex === null ? (
              <button className="btn btn-primary" onClick={startReplay} disabled={busy}>
                <Play size={14} /> 30s Live Replay
              </button>
            ) : (
              <button className="btn btn-danger" onClick={stopReplay}>
                <Square size={14} /> Stop Replay
              </button>
            )}
            <button className="btn" onClick={onEvaluateNow} disabled={busy}>
              <RefreshCw size={14} /> Re-evaluate
            </button>
          </div>
        </div>
      </div>

      {/* 30-Second Replay Progress Bar */}
      {replayIndex !== null && (
        <div className="replay-banner">
          <div className="alt-row-top">
            <strong>
              Live Fog Replay — Step {replayIndex + 1} / {REPLAY_STEPS.length}:{' '}
              {REPLAY_STEPS[replayIndex].label}
            </strong>
            <span className="tag">{REPLAY_STEPS[replayIndex].caption}</span>
          </div>
          <div className="replay-steps">
            {REPLAY_STEPS.map((s, i) => (
              <div
                key={s.label}
                className={`replay-step ${i === replayIndex ? 'active' : i < replayIndex ? 'done' : ''}`}
              >
                {s.label}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4 Core KPIs */}
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-label">Expected Margin</div>
          <div className="metric-val">{ev.marginMinutes.expected} min</div>
          <div className="metric-sub">
            Worst-case: {ev.marginMinutes.pessimistic}m • Best: {ev.marginMinutes.optimistic}m
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Platform Transfer ({journey.transferStation})</div>
          <div className="metric-val">{ev.transferEstimate.expectedMinutes} min</div>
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
          <div className="metric-label">SNS Alert Status</div>
          <div className="metric-val">{ev.notificationType.replace(/_/g, ' ')}</div>
          <div className="metric-sub">Alerts dispatched: {journey.alertHistory.length}</div>
        </div>
      </div>

      {/* SVG Uncertainty Cone Timeline */}
      <UncertaintyTimeline
        evaluation={ev}
        transferStation={journey.transferStation}
        leg2TrainNumber={journey.leg2.trainNumber}
      />

      {/* Station Platform Transfer Map */}
      <div style={{ marginTop: 16 }}>
        <PlatformTransferMap
          stationCode={journey.transferStation}
          transferEstimate={ev.transferEstimate}
          mobilityProfile={journey.mobilityProfile}
        />
      </div>

      {/* Diagnostic Factors */}
      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <CloudFog size={16} /> Risk Engine Reasoning (IST)
          </span>
          <span className="tag">Evaluated {formatIstTime(ev.evaluatedAt)}</span>
        </div>
        <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--muted)', fontSize: '0.82rem' }}>
          {ev.factors.map((f, i) => (
            <li key={i} style={{ marginBottom: 4 }}>
              {f}
            </li>
          ))}
        </ul>
      </div>

      {/* Interactive Fog Mode Scenario Simulator */}
      <div className="card">
        <div className="card-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Radio size={16} /> Fog Chaos Simulator (EventBridge → Lambda → DynamoDB → SNS)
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
          <button
            className="btn"
            disabled={busy}
            onClick={() => onSimulate('reset_baseline')}
          >
            Reset to Baseline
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

      {/* Next Viable Services + Telemetry Packets */}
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
                    Est Dep {formatIstTime(alt.estimatedDeparture)} (PF {alt.platform}) • Buffer: +
                    {alt.bufferAfterExpectedMinutes} min (worst-case{' '}
                    {alt.bufferAfterPessimisticMinutes}m)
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
                    Observed {formatIstTime(t.observedAt)} • Fog: {t.fogSeverity} • PF:{' '}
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

      {/* AWS Pipeline & Anti-Spam Inspector + Live SNS Payload */}
      <AwsPipelineInspector journey={journey} backendMode={backendMode} />
    </div>
  );
}
