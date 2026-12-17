export type FogSeverity = 'clear' | 'moderate' | 'dense' | 'severe';

export type MobilityProfile = 'standard' | 'heavy_luggage' | 'elderly_accessible';

export type AlertState =
  | 'MONITORING'
  | 'WATCH'
  | 'AT_RISK'
  | 'MISSED'
  | 'SAFE'
  | 'COMPLETED';

export type TelemetrySource =
  | 'ntes_feed'
  | 'station_radar'
  | 'crowd_probe'
  | 'simulated';

export interface StationProfile {
  code: string;
  name: string;
  city: string;
  platforms: number;
  /** Island platform pairs that share the same physical concourse without using a foot-over-bridge */
  islandPairs: Array<[number, number]>;
  /** Average minutes to climb up/down a Foot-Over-Bridge or subway */
  fobClimbMinutes: number;
  /** Minutes per platform gap when crossing tracks */
  perPlatformGapMinutes: number;
  /** Congestion multiplier during winter fog (1.0 - 1.5) */
  fogCongestionFactor: number;
  hasEscalators: boolean;
}

export interface TrainStop {
  stationCode: string;
  /** Minutes offset from 00:00 of Day 0 */
  arrivalOffsetMinutes: number | null;
  departureOffsetMinutes: number | null;
  defaultPlatform: number;
}

export interface TrainService {
  trainNumber: string;
  trainName: string;
  category: 'Shatabdi' | 'Rajdhani' | 'Vande Bharat' | 'Superfast' | 'Express' | 'MEMU';
  stops: TrainStop[];
}

export interface TelemetryObservation {
  trainNumber: string;
  observedAt: string; // ISO timestamp
  reportedDelayMinutes: number;
  /** Positive = losing more time, negative = making up time */
  delayVelocityMinPerHour?: number;
  fogSeverity: FogSeverity;
  platform?: number | null;
  /** 0.1 to 1.0 */
  confidence?: number;
  source: TelemetrySource;
  arrivedAtTransfer?: boolean;
  sequenceId?: number;
  note?: string;
}

export interface JourneyLegInput {
  trainNumber: string;
  trainName: string;
  fromStation: string;
  toStation: string;
  scheduledTime: string; // ISO timestamp (arrival for leg1, departure for leg2)
  expectedPlatform?: number | null;
}

export interface Journey {
  journeyId: string;
  passengerName: string;
  contactEmail?: string;
  contactPhone?: string;
  transferStation: string;
  mobilityProfile: MobilityProfile;
  leg1: JourneyLegInput;
  leg2: JourneyLegInput;
  alertState: AlertState;
  createdAt: string;
  updatedAt: string;
  lastAlertedAt?: string;
  lastAlertSignature?: string;
  leg1LatestTelemetry?: TelemetryObservation;
  leg2LatestTelemetry?: TelemetryObservation;
  telemetryHistory: TelemetryObservation[];
  alertHistory: AlertAuditEntry[];
  decisionHistory?: DecisionLogEntry[];
  latestEvaluation?: RiskEvaluation;
}

export interface DecisionLogEntry {
  id: string;
  timestamp: string;
  state: AlertState;
  action: 'SNS_SENT' | 'SUPPRESSED_COOLDOWN' | 'PACKET_REJECTED' | 'EVALUATED';
  missProbability: number;
  expectedSlackMinutes: number;
  stalenessMinutes: number;
  reason: string;
}

export interface AlertAuditEntry {
  id: string;
  timestamp: string;
  previousState: AlertState;
  newState: AlertState;
  channel: 'SNS' | 'INTERNAL';
  reason: string;
  missProbability: number;
  recommendedTrainNumber?: string;
  delivered: boolean;
  formattedMessage?: string;
}

export interface TransferEstimate {
  minMinutes: number;
  expectedMinutes: number;
  p90Minutes: number;
  breakdown: {
    samePlatform: boolean;
    sameIsland: boolean;
    platformUnknown: boolean;
    leg1Platform: number | null;
    leg2Platform: number | null;
    platformGap: number;
    baseWalkMinutes: number;
    bridgePenaltyMinutes: number;
    mobilityMultiplier: number;
    fogCrowdPenaltyMinutes: number;
  };
}

export interface AlternativeService {
  trainNumber: string;
  trainName: string;
  category: TrainService['category'];
  fromStation: string;
  toStation: string;
  scheduledDeparture: string; // ISO
  estimatedDeparture: string; // ISO
  scheduledArrival: string; // ISO
  platform: number;
  bufferAfterPessimisticMinutes: number;
  bufferAfterExpectedMinutes: number;
  feasibility: 'COMFORTABLE' | 'TIGHT' | 'BACKUP_ONLY';
  fogDelayMinutes: number;
}

export interface RiskEvaluation {
  evaluatedAt: string;
  previousState: AlertState;
  nextState: AlertState;
  missProbability: number;
  stalenessMinutes: number;
  isTelemetryStale: boolean;
  fogSeverity: FogSeverity;
  arrivalEstimate: {
    scheduled: string;
    expected: string;
    optimistic: string;
    pessimistic: string;
    reportedDelayMinutes: number;
    projectedDriftMinutes: number;
    uncertaintyMinutes: number;
  };
  leg2Estimate: {
    scheduledDeparture: string;
    estimatedDeparture: string;
    reportedDelayMinutes: number;
  };
  transferEstimate: TransferEstimate;
  marginMinutes: {
    optimistic: number;
    expected: number;
    pessimistic: number;
  };
  shouldNotifySns: boolean;
  notificationType:
    | 'NONE'
    | 'AT_RISK_ALERT'
    | 'STALE_BLACKOUT_HEADSUP'
    | 'PLATFORM_CHANGE_ESCALATION'
    | 'MISSED_CONNECTION'
    | 'RECOVERY_SAFE';
  notificationReason: string;
  recommendedAlternatives: AlternativeService[];
  summary: string;
  factors: string[];
}
