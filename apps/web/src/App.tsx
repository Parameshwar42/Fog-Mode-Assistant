import { useCallback, useEffect, useState } from 'react';
import {
  STATION_LIST,
  TRAIN_SERVICES,
  type Journey,
  type StationProfile,
  type TelemetryObservation,
  type TrainService,
} from '@fogmod/core';
import { CloudFog, Clock, Trash2, X } from 'lucide-react';
import {
  fogApi,
  type CreateJourneyPayload,
  type DemoScenarioId,
} from './api';
import { JourneyForm } from './components/JourneyForm';
import { RiskCockpit } from './components/RiskCockpit';

const LIVE_AWS_API_URL = 'https://bh4nv5hbt3.execute-api.ap-southeast-2.amazonaws.com';
const DEFAULT_API_URL = import.meta.env.VITE_API_URL || LIVE_AWS_API_URL;

export function App() {
  const [apiUrl, setApiUrl] = useState(DEFAULT_API_URL);
  const [draftUrl, setDraftUrl] = useState(DEFAULT_API_URL);
  const [backendMode, setBackendMode] = useState<'aws' | 'local' | 'offline'>('offline');
  const [stations, setStations] = useState<StationProfile[]>(STATION_LIST);
  const [trains, setTrains] = useState<TrainService[]>(TRAIN_SERVICES);
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadAll = useCallback(async (url: string) => {
    try {
      const [meta, list] = await Promise.all([
        fogApi.metadata(url),
        fogApi.listJourneys(url),
      ]);
      setStations(meta.stations);
      setTrains(meta.trains);
      setJourneys(list.journeys);
      setBackendMode(list.mode);
      setSelectedId((prev) =>
        list.journeys.some((j) => j.journeyId === prev)
          ? prev
          : list.journeys[0]?.journeyId ?? ''
      );
    } catch (err) {
      setBackendMode('offline');
      setToast(
        err instanceof Error
          ? `Cannot reach API (${url}): ${err.message}`
          : 'Cannot reach API'
      );
    }
  }, []);

  useEffect(() => {
    void loadAll(apiUrl);
  }, [apiUrl, loadAll]);

  const selectedJourney =
    journeys.find((j) => j.journeyId === selectedId) ?? journeys[0] ?? null;

  function upsertJourney(updated: Journey) {
    setJourneys((prev) => {
      const exists = prev.some((j) => j.journeyId === updated.journeyId);
      return exists
        ? prev.map((j) => (j.journeyId === updated.journeyId ? updated : j))
        : [updated, ...prev];
    });
    setSelectedId(updated.journeyId);
  }

  async function handleCreate(payload: CreateJourneyPayload) {
    setBusy(true);
    try {
      const { journey } = await fogApi.createJourney(apiUrl, payload);
      upsertJourney(journey);
      setToast(`Created & evaluated journey ${journey.journeyId} (${journey.alertState}).`);
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Failed to create journey');
    } finally {
      setBusy(false);
    }
  }

  async function handleSimulate(scenario: DemoScenarioId) {
    if (!selectedJourney) return;
    setBusy(true);
    try {
      const res = await fogApi.simulateScenario(apiUrl, selectedJourney.journeyId, scenario);
      if (res.journey) upsertJourney(res.journey);
      setToast(res.note);
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Simulation failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleSendTelemetry(obs: TelemetryObservation) {
    if (!selectedJourney) return;
    setBusy(true);
    try {
      const res = await fogApi.sendTelemetry(apiUrl, selectedJourney.journeyId, obs);
      if (res.journey) upsertJourney(res.journey);
      setToast(
        res.accepted > 0
          ? `Ingested telemetry for train ${obs.trainNumber}; EventBridge -> Evaluator ran.`
          : 'Telemetry packet ignored (duplicate or older than newest snapshot).'
      );
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Telemetry ingest failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleEvaluateNow() {
    if (!selectedJourney) return;
    setBusy(true);
    try {
      const { journey } = await fogApi.evaluateJourney(apiUrl, selectedJourney.journeyId);
      upsertJourney(journey);
      setToast(`Re-evaluated ${journey.journeyId}: ${journey.alertState}`);
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Evaluation failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleWatchdogTick() {
    setBusy(true);
    try {
      const res = await fogApi.runWatchdogTick(apiUrl);
      await loadAll(apiUrl);
      setToast(
        `EventBridge Watchdog tick: evaluated ${res.evaluatedCount} active journey(s), dispatched ${res.alertsSent} SNS alert(s).`
      );
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Watchdog failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(journeyId: string) {
    setBusy(true);
    try {
      await fogApi.deleteJourney(apiUrl, journeyId);
      const remaining = journeys.filter((j) => j.journeyId !== journeyId);
      setJourneys(remaining);
      if (selectedId === journeyId) {
        setSelectedId(remaining[0]?.journeyId ?? '');
      }
      setToast(`Deleted journey ${journeyId}`);
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <CloudFog size={22} />
          </div>
          <div>
            <h1>Fog Mode</h1>
            <p>
              Catch your second train even when winter fog cuts the feed.
            </p>
          </div>
        </div>

        <div className="aws-tags">
          <span className="tag">EventBridge</span>
          <span className="tag">Lambda</span>
          <span className="tag">DynamoDB</span>
          <span className="tag">SNS</span>
          <span className={`pill pill-${backendMode === 'offline' ? 'AT_RISK' : 'SAFE'}`}>
            {backendMode === 'aws'
              ? 'LIVE AWS'
              : backendMode === 'local'
                ? 'LOCAL EMULATOR'
                : 'API OFFLINE'}
          </span>
        </div>

        <div className="endpoint-bar">
          <input
            className="endpoint-input"
            value={draftUrl}
            onChange={(e) => setDraftUrl(e.target.value)}
            placeholder="AWS API URL or http://localhost:4000"
            aria-label="Backend API URL"
          />
          <button
            className="btn"
            onClick={() => setApiUrl(draftUrl)}
            disabled={busy}
          >
            Connect
          </button>
          <button
            className="btn"
            onClick={() => {
              setDraftUrl(LIVE_AWS_API_URL);
              setApiUrl(LIVE_AWS_API_URL);
            }}
            disabled={busy}
            title="Switch to deployed AWS API Gateway"
          >
            Live AWS
          </button>
          <button
            className="btn btn-primary"
            onClick={handleWatchdogTick}
            disabled={busy || backendMode === 'offline'}
          >
            <Clock size={14} /> Run Watchdog Tick
          </button>
        </div>
      </header>

      {toast && (
        <div className="toast-float" role="status">
          <span style={{ flex: 1 }}>{toast}</span>
          <button
            className="btn"
            style={{ padding: '4px 6px' }}
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
          >
            <X size={13} />
          </button>
        </div>
      )}

      <div className="main-grid">
        <aside>
          <div className="card">
            <div className="card-title">
              <span>Monitored Trips ({journeys.length})</span>
            </div>
            {journeys.length === 0 ? (
              <p className="muted">No trips yet. Create one below.</p>
            ) : (
              <div className="journey-list">
                {journeys.map((j) => (
                  <div
                    key={j.journeyId}
                    className={`journey-item ${j.journeyId === selectedJourney?.journeyId ? 'active' : ''}`}
                    onClick={() => setSelectedId(j.journeyId)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') setSelectedId(j.journeyId);
                    }}
                  >
                    <div className="journey-item-top">
                      <span>
                        {j.leg1.fromStation} → {j.transferStation} → {j.leg2.toStation}
                      </span>
                      <span className={`pill pill-${j.alertState}`}>{j.alertState}</span>
                    </div>
                    <div className="journey-item-sub">
                      {j.passengerName} • {j.leg1.trainNumber} ➔ {j.leg2.trainNumber}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginTop: 6,
                      }}
                    >
                      <span className="muted" style={{ fontSize: '0.73rem' }}>
                        Risk:{' '}
                        {j.latestEvaluation
                          ? `${Math.round(j.latestEvaluation.missProbability * 100)}%`
                          : '—'}
                      </span>
                      <button
                        className="btn"
                        style={{ padding: '4px 7px', fontSize: '0.72rem' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDelete(j.journeyId);
                        }}
                        title="Delete trip"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <JourneyForm
            stations={stations}
            trains={trains}
            submitting={busy}
            onCreate={handleCreate}
          />
        </aside>

        <main>
          {selectedJourney ? (
            <RiskCockpit
              journey={selectedJourney}
              backendMode={backendMode}
              busy={busy}
              onSimulate={handleSimulate}
              onSendTelemetry={handleSendTelemetry}
              onEvaluateNow={handleEvaluateNow}
            />
          ) : (
            <div className="card">
              <p className="muted">
                Select or create a two-leg journey to inspect connection risk, patchy telemetry drift, and alternative services.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
