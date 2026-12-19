import { useState } from 'react';
import type {
  FogSeverity,
  MobilityProfile,
  StationProfile,
  TrainService,
} from '@fogmod/core';
import { PlusCircle, Sparkles } from 'lucide-react';
import type { CreateJourneyPayload } from '../api';

interface JourneyFormProps {
  stations: StationProfile[];
  trains: TrainService[];
  submitting: boolean;
  onCreate: (payload: CreateJourneyPayload) => Promise<void>;
}

const QUICK_PRESETS = [
  {
    label: 'NDLS → CNB → PRYJ',
    transfer: 'CNB',
    origin: 'NDLS',
    dest: 'PRYJ',
    leg1: '12004',
    leg2: '14114',
    pf1: '4',
    pf2: '9',
    layover: 35,
    delay: 16,
    fog: 'dense' as FogSeverity,
  },
  {
    label: 'NDLS → UMB Fog',
    transfer: 'NDLS',
    origin: 'CNB',
    dest: 'UMB',
    leg1: '12418',
    leg2: '12925',
    pf1: '12',
    pf2: '14',
    layover: 40,
    delay: 22,
    fog: 'severe' as FogSeverity,
  },
  {
    label: 'AGC → CNB → LKO',
    transfer: 'CNB',
    origin: 'AGC',
    dest: 'LKO',
    leg1: '12180',
    leg2: '64206',
    pf1: '7',
    pf2: '10',
    layover: 28,
    delay: 12,
    fog: 'moderate' as FogSeverity,
  },
];

export function JourneyForm({
  stations,
  trains,
  submitting,
  onCreate,
}: JourneyFormProps) {
  const [passengerName, setPassengerName] = useState('Aarav');
  const [transferStation, setTransferStation] = useState('CNB');
  const [leg1TrainNumber, setLeg1TrainNumber] = useState('22436');
  const [leg2TrainNumber, setLeg2TrainNumber] = useState('14164');
  const [leg1Origin, setLeg1Origin] = useState('NDLS');
  const [leg2Dest, setLeg2Dest] = useState('PRYJ');
  const [leg1Platform, setLeg1Platform] = useState('1');
  const [leg2Platform, setLeg2Platform] = useState('8');
  const [arrivesInMin, setArrivesInMin] = useState(45);
  const [layoverMin, setLayoverMin] = useState(32);
  const [initialDelayMinutes, setInitialDelayMinutes] = useState(14);
  const [initialFogSeverity, setInitialFogSeverity] = useState<FogSeverity>('dense');
  const [mobilityProfile, setMobilityProfile] = useState<MobilityProfile>('standard');

  const leg1Service = trains.find((t) => t.trainNumber === leg1TrainNumber);
  const leg2Service = trains.find((t) => t.trainNumber === leg2TrainNumber);

  function applyPreset(p: (typeof QUICK_PRESETS)[number]) {
    setTransferStation(p.transfer);
    setLeg1Origin(p.origin);
    setLeg2Dest(p.dest);
    setLeg1TrainNumber(p.leg1);
    setLeg2TrainNumber(p.leg2);
    setLeg1Platform(p.pf1);
    setLeg2Platform(p.pf2);
    setLayoverMin(p.layover);
    setInitialDelayMinutes(p.delay);
    setInitialFogSeverity(p.fog);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const now = Date.now();
    const leg1Arrival = new Date(now + arrivesInMin * 60_000).toISOString();
    const leg2Departure = new Date(now + (arrivesInMin + layoverMin) * 60_000).toISOString();

    await onCreate({
      passengerName,
      transferStation,
      mobilityProfile,
      leg1: {
        trainNumber: leg1TrainNumber,
        trainName: leg1Service?.trainName ?? `Train ${leg1TrainNumber}`,
        fromStation: leg1Origin,
        toStation: transferStation,
        scheduledTime: leg1Arrival,
        expectedPlatform: leg1Platform ? Number(leg1Platform) : null,
      },
      leg2: {
        trainNumber: leg2TrainNumber,
        trainName: leg2Service?.trainName ?? `Train ${leg2TrainNumber}`,
        fromStation: transferStation,
        toStation: leg2Dest,
        scheduledTime: leg2Departure,
        expectedPlatform: leg2Platform ? Number(leg2Platform) : null,
      },
      initialFogSeverity,
      initialDelayMinutes,
    });
  }

  return (
    <form className="card form-grid" onSubmit={handleSubmit}>
      <h2 className="card-title">
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Sparkles size={15} color="#38bdf8" /> Track a 2-Leg Trip
        </span>
      </h2>

      <div>
        <div className="muted" style={{ fontSize: '0.7rem', marginBottom: 6, fontWeight: 700 }}>
          1-TAP POPULAR WINTER ROUTES
        </div>
        <div className="preset-chips">
          {QUICK_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className="chip-btn"
              onClick={() => applyPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="form-row-2">
        <label className="field">
          Traveler
          <input
            value={passengerName}
            onChange={(e) => setPassengerName(e.target.value)}
            required
          />
        </label>
        <label className="field">
          Transfer Junction
          <select
            value={transferStation}
            onChange={(e) => setTransferStation(e.target.value)}
          >
            {stations.map((s) => (
              <option key={s.code} value={s.code}>
                {s.code} — {s.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="form-row-2">
        <label className="field">
          Leg 1 Origin
          <select value={leg1Origin} onChange={(e) => setLeg1Origin(e.target.value)}>
            {stations.map((s) => (
              <option key={s.code} value={s.code}>
                {s.code} ({s.city})
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Leg 1 Train
          <select
            value={leg1TrainNumber}
            onChange={(e) => setLeg1TrainNumber(e.target.value)}
          >
            {trains.map((t) => (
              <option key={t.trainNumber} value={t.trainNumber}>
                {t.trainNumber} {t.trainName}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="form-row-2">
        <label className="field">
          Leg 2 Train
          <select
            value={leg2TrainNumber}
            onChange={(e) => setLeg2TrainNumber(e.target.value)}
          >
            {trains.map((t) => (
              <option key={t.trainNumber} value={t.trainNumber}>
                {t.trainNumber} {t.trainName}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Destination
          <select value={leg2Dest} onChange={(e) => setLeg2Dest(e.target.value)}>
            {stations.map((s) => (
              <option key={s.code} value={s.code}>
                {s.code} ({s.city})
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="form-row-2">
        <label className="field">
          Leg 1 PF (blank = ?)
          <input
            type="number"
            min={1}
            max={20}
            value={leg1Platform}
            onChange={(e) => setLeg1Platform(e.target.value)}
            placeholder="Unknown"
          />
        </label>
        <label className="field">
          Leg 2 PF (blank = ?)
          <input
            type="number"
            min={1}
            max={20}
            value={leg2Platform}
            onChange={(e) => setLeg2Platform(e.target.value)}
            placeholder="Unknown"
          />
        </label>
      </div>

      <div className="form-row-2">
        <label className="field">
          Arrives in (min)
          <input
            type="number"
            min={5}
            max={360}
            value={arrivesInMin}
            onChange={(e) => setArrivesInMin(Number(e.target.value))}
          />
        </label>
        <label className="field">
          Layover (min)
          <input
            type="number"
            min={5}
            max={240}
            value={layoverMin}
            onChange={(e) => setLayoverMin(Number(e.target.value))}
          />
        </label>
      </div>

      <label className="field">
        Current Delay (min)
        <input
          type="number"
          min={0}
          max={240}
          value={initialDelayMinutes}
          onChange={(e) => setInitialDelayMinutes(Number(e.target.value))}
        />
      </label>

      <div>
        <div className="muted" style={{ fontSize: '0.72rem', marginBottom: 5, fontWeight: 600 }}>
          Fog Visibility
        </div>
        <div className="seg-group seg-group-4">
          {(['clear', 'moderate', 'dense', 'severe'] as FogSeverity[]).map((fog) => (
            <button
              key={fog}
              type="button"
              className={`seg-btn ${initialFogSeverity === fog ? 'active' : ''}`}
              onClick={() => setInitialFogSeverity(fog)}
            >
              {fog.charAt(0).toUpperCase() + fog.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="muted" style={{ fontSize: '0.72rem', marginBottom: 5, fontWeight: 600 }}>
          Walk Speed / Luggage
        </div>
        <div className="seg-group">
          {(
            [
              ['standard', 'Solo 1.0x'],
              ['heavy_luggage', 'Bags 1.35x'],
              ['elderly_accessible', 'Assist 1.7x'],
            ] as Array<[MobilityProfile, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`seg-btn ${mobilityProfile === id ? 'active' : ''}`}
              onClick={() => setMobilityProfile(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <button className="btn btn-primary" type="submit" disabled={submitting}>
        <PlusCircle size={15} />
        {submitting ? 'Syncing to AWS...' : 'Start Fog Mode Guard'}
      </button>
    </form>
  );
}
