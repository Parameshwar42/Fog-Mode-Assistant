import { useState } from 'react';
import type {
  FogSeverity,
  MobilityProfile,
  StationProfile,
  TrainService,
} from '@fogmod/core';
import { PlusCircle } from 'lucide-react';
import type { CreateJourneyPayload } from '../api';

interface JourneyFormProps {
  stations: StationProfile[];
  trains: TrainService[];
  submitting: boolean;
  onCreate: (payload: CreateJourneyPayload) => Promise<void>;
}

export function JourneyForm({
  stations,
  trains,
  submitting,
  onCreate,
}: JourneyFormProps) {
  const [passengerName, setPassengerName] = useState('Riya');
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
        <span>Monitor New 2-Leg Trip</span>
      </h2>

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
          Final Destination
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
          Leg 1 Arrival PF (blank = unknown)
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
          Leg 2 Departure PF (blank = unknown)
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
          Leg 1 arrives in (min)
          <input
            type="number"
            min={5}
            max={360}
            value={arrivesInMin}
            onChange={(e) => setArrivesInMin(Number(e.target.value))}
          />
        </label>
        <label className="field">
          Scheduled layover (min)
          <input
            type="number"
            min={5}
            max={240}
            value={layoverMin}
            onChange={(e) => setLayoverMin(Number(e.target.value))}
          />
        </label>
      </div>

      <div className="form-row-2">
        <label className="field">
          Initial Delay (min)
          <input
            type="number"
            min={0}
            max={240}
            value={initialDelayMinutes}
            onChange={(e) => setInitialDelayMinutes(Number(e.target.value))}
          />
        </label>
        <label className="field">
          Fog Severity
          <select
            value={initialFogSeverity}
            onChange={(e) => setInitialFogSeverity(e.target.value as FogSeverity)}
          >
            <option value="clear">Clear</option>
            <option value="moderate">Moderate Fog</option>
            <option value="dense">Dense Fog</option>
            <option value="severe">Severe Visibility (&lt;50m)</option>
          </select>
        </label>
      </div>

      <label className="field">
        Platform Change Profile
        <select
          value={mobilityProfile}
          onChange={(e) => setMobilityProfile(e.target.value as MobilityProfile)}
        >
          <option value="standard">Standard Traveler (1.0x)</option>
          <option value="heavy_luggage">Heavy Winter Luggage (1.35x)</option>
          <option value="elderly_accessible">Elderly / Lift Needed (1.7x)</option>
        </select>
      </label>

      <button className="btn btn-primary" type="submit" disabled={submitting}>
        <PlusCircle size={15} />
        {submitting ? 'Creating & Evaluating...' : 'Start Fog Mode Monitoring'}
      </button>
    </form>
  );
}
