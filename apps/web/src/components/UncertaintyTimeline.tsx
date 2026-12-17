import { formatIstTime, type RiskEvaluation } from '@fogmod/core';

interface UncertaintyTimelineProps {
  evaluation: RiskEvaluation;
  transferStation: string;
  leg2TrainNumber: string;
}

export function UncertaintyTimeline({
  evaluation,
  transferStation,
  leg2TrainNumber,
}: UncertaintyTimelineProps) {
  const schedMs = new Date(evaluation.arrivalEstimate.scheduled).getTime();
  const optMs = new Date(evaluation.arrivalEstimate.optimistic).getTime();
  const expMs = new Date(evaluation.arrivalEstimate.expected).getTime();
  const pessMs = new Date(evaluation.arrivalEstimate.pessimistic).getTime();
  const transferEndExpMs = expMs + evaluation.transferEstimate.expectedMinutes * 60_000;
  const transferEndP90Ms = pessMs + evaluation.transferEstimate.p90Minutes * 60_000;
  const leg2Ms = new Date(evaluation.leg2Estimate.estimatedDeparture).getTime();

  const minMs = Math.min(schedMs, optMs) - 6 * 60_000;
  const maxMs = Math.max(transferEndP90Ms, leg2Ms) + 8 * 60_000;
  const span = Math.max(1, maxMs - minMs);

  const toPct = (ms: number) => Math.max(2, Math.min(98, ((ms - minMs) / span) * 100));

  const schedX = toPct(schedMs);
  const optX = toPct(optMs);
  const expX = toPct(expMs);
  const pessX = toPct(pessMs);
  const transferEndX = toPct(transferEndExpMs);
  const leg2X = toPct(leg2Ms);

  const coneColor =
    evaluation.nextState === 'AT_RISK' || evaluation.nextState === 'MISSED'
      ? '#f43f5e'
      : evaluation.nextState === 'WATCH'
        ? '#f59e0b'
        : '#38bdf8';

  return (
    <div className="viz-card">
      <div className="card-title" style={{ marginBottom: 8 }}>
        <span>Arrival Uncertainty Cone vs. Leg {leg2TrainNumber} Departure</span>
        <span className="tag">
          Uncertainty ±{evaluation.arrivalEstimate.uncertaintyMinutes}m • Feed age{' '}
          {evaluation.stalenessMinutes}m
        </span>
      </div>

      <svg
        viewBox="0 0 800 138"
        width="100%"
        height="138"
        role="img"
        aria-label="Arrival uncertainty cone and transfer margin timeline"
        style={{ display: 'block', overflow: 'visible' }}
      >
        <defs>
          <linearGradient id="fogConeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={coneColor} stopOpacity="0.16" />
            <stop offset="55%" stopColor={coneColor} stopOpacity="0.45" />
            <stop offset="100%" stopColor={coneColor} stopOpacity="0.18" />
          </linearGradient>
        </defs>

        {/* Base rail line */}
        <line x1="16" y1="68" x2="784" y2="68" stroke="rgba(148,179,219,0.28)" strokeWidth="3" />

        {/* Scheduled arrival marker */}
        <line
          x1={schedX * 8}
          y1="30"
          x2={schedX * 8}
          y2="90"
          stroke="#94a3b8"
          strokeDasharray="4 4"
          strokeWidth="1.5"
        />
        <text x={schedX * 8} y="22" fill="#94a3b8" fontSize="11" textAnchor="middle">
          Sched {formatIstTime(evaluation.arrivalEstimate.scheduled)}
        </text>

        {/* Uncertainty Cone Band (Optimistic -> Pessimistic) */}
        <polygon
          points={`${optX * 8},54 ${expX * 8},42 ${pessX * 8},36 ${pessX * 8},100 ${expX * 8},94 ${optX * 8},82`}
          fill="url(#fogConeGrad)"
          stroke={coneColor}
          strokeWidth="1.5"
        />

        {/* Platform Transfer Window Bar (Expected Arrival -> Ready at Leg 2 PF) */}
        <rect
          x={expX * 8}
          y="60"
          width={Math.max(8, (transferEndX - expX) * 8)}
          height="16"
          rx="4"
          fill="rgba(56, 189, 248, 0.35)"
          stroke="#38bdf8"
          strokeWidth="1.5"
        />
        <text
          x={(expX + (transferEndX - expX) / 2) * 8}
          y="118"
          fill="#7dd3fc"
          fontSize="11"
          textAnchor="middle"
        >
          {transferStation} Walk ({evaluation.transferEstimate.expectedMinutes}m)
        </text>

        {/* Expected Arrival dot */}
        <circle cx={expX * 8} cy="68" r="6" fill={coneColor} stroke="#08101c" strokeWidth="2" />
        <text x={expX * 8} y="24" fill="#eef4ff" fontSize="11" fontWeight="700" textAnchor="middle">
          Exp {formatIstTime(evaluation.arrivalEstimate.expected)}
        </text>

        {/* Pessimistic boundary */}
        <line
          x1={pessX * 8}
          y1="36"
          x2={pessX * 8}
          y2="100"
          stroke={coneColor}
          strokeWidth="1.5"
          strokeDasharray="2 2"
        />
        <text x={pessX * 8} y="132" fill="#fda4af" fontSize="10.5" textAnchor="middle">
          Worst {formatIstTime(evaluation.arrivalEstimate.pessimistic)}
        </text>

        {/* Leg 2 Departure Cutoff */}
        <line
          x1={leg2X * 8}
          y1="20"
          x2={leg2X * 8}
          y2="106"
          stroke="#22c55e"
          strokeWidth="2.5"
        />
        <circle cx={leg2X * 8} cy="68" r="6" fill="#22c55e" stroke="#08101c" strokeWidth="2" />
        <text x={leg2X * 8} y="14" fill="#86efac" fontSize="11" fontWeight="700" textAnchor="middle">
          Leg 2 Dep {formatIstTime(evaluation.leg2Estimate.estimatedDeparture)}
        </text>
      </svg>
    </div>
  );
}
