import { getStationProfile, type MobilityProfile, type TransferEstimate } from '@fogmod/core';

interface PlatformTransferMapProps {
  stationCode: string;
  transferEstimate: TransferEstimate;
  mobilityProfile: MobilityProfile;
}

export function PlatformTransferMap({
  stationCode,
  transferEstimate,
  mobilityProfile,
}: PlatformTransferMapProps) {
  const station = getStationProfile(stationCode);
  const platforms = Array.from({ length: station.platforms }, (_, i) => i + 1);
  const p1 = transferEstimate.breakdown.leg1Platform;
  const p2 = transferEstimate.breakdown.leg2Platform;

  const isSameIsland = (pf: number) => {
    if (p1 === null) return false;
    return station.islandPairs.some(
      ([a, b]) => (a === p1 && b === pf) || (b === p1 && a === pf)
    );
  };

  return (
    <div className="card">
      <div className="card-title">
        <span>
          {station.name} ({station.code}) Platform Map
        </span>
        <span className="tag">
          {transferEstimate.breakdown.samePlatform
            ? 'Same Platform'
            : transferEstimate.breakdown.sameIsland
              ? 'Shared Island (No FOB)'
              : transferEstimate.breakdown.platformUnknown
                ? 'PF Unconfirmed'
                : `FOB Crossing (${transferEstimate.breakdown.platformGap} PF gap)`}
        </span>
      </div>

      <div className="pf-grid" role="list" aria-label="Station platforms">
        {platforms.map((pf) => {
          const isLeg1 = p1 === pf;
          const isLeg2 = p2 === pf;
          const sharedIsland = !isLeg1 && isSameIsland(pf);
          const classes = [
            'pf-box',
            isLeg1 ? 'pf-leg1' : '',
            isLeg2 ? 'pf-leg2' : '',
            sharedIsland ? 'pf-island' : '',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <div key={pf} className={classes} role="listitem">
              <div className="pf-num">PF {pf}</div>
              <div className="pf-role">
                {isLeg1 && isLeg2
                  ? 'Leg 1 & 2'
                  : isLeg1
                    ? 'Leg 1 Arr'
                    : isLeg2
                      ? 'Leg 2 Dep'
                      : sharedIsland
                        ? 'Same Island'
                        : 'Track'}
              </div>
            </div>
          );
        })}
      </div>

      <div className="pf-summary-row">
        <div>
          <span className="muted">Expected Walk:</span>{' '}
          <strong>{transferEstimate.expectedMinutes} min</strong>
        </div>
        <div>
          <span className="muted">P90 Worst-Case:</span>{' '}
          <strong>{transferEstimate.p90Minutes} min</strong>
        </div>
        <div>
          <span className="muted">Bridge Penalty:</span>{' '}
          <strong>+{transferEstimate.breakdown.bridgePenaltyMinutes}m</strong>
        </div>
        <div>
          <span className="muted">Fog Crowd ({mobilityProfile.replace('_', ' ')}):</span>{' '}
          <strong>
            +{transferEstimate.breakdown.fogCrowdPenaltyMinutes}m ({transferEstimate.breakdown.mobilityMultiplier}x)
          </strong>
        </div>
      </div>
    </div>
  );
}
