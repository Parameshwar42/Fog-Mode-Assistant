# Fog Mode — Winter Rail Connection Guard on AWS

Built for **Winter Hacks (Bharat Builds Tour — WeMakeDevs & AWS Builder Center)**.

**Live AWS Web App & API:** `https://bh4nv5hbt3.execute-api.ap-southeast-2.amazonaws.com`

> **Problem:** You're taking two trains home in winter fog and your first train is running late. Enter both legs of the trip and get a timely heads-up if your connection is at risk, along with the next viable service you could take.
>
> **The Hard Part:** Deciding *when* to send an alert when train updates are patchy (telemetry blackouts, out-of-order packets) and the time it takes to change platforms varies by station layout, Foot-Over-Bridge crossings, crowd congestion, and traveler mobility.

---

## Architecture (`EventBridge` • `Lambda` • `DynamoDB` • `SNS`)

1. **Telemetry Ingestor Lambda (`fogmod-ingestor`)**: Accepts train updates (`POST /telemetry`), rejects stale out-of-order/duplicate packets (`shouldAcceptTelemetry`), and publishes `TrainTelemetryReceived` to **Amazon EventBridge** (`FogModeTelemetryBus`).
2. **Connection Risk Evaluator Lambda (`fogmod-evaluator`)**: Triggered by EventBridge rules. Runs the `@fogmod/core` decision engine:
   - **Patchy Telemetry & Staleness Cone**: Models expected delay drift + widening arrival uncertainty when updates go silent during dense winter fog.
   - **Dynamic Platform-Change Buffer**: Computes `min / expected / p90` transfer times per junction (`NDLS`, `CNB`, `PRYJ`, `LKO`, `UMB`, `AGC`, `GZB`, `ANVT`, `BSB`, `DDU`) using island-platform adjacency, Foot-Over-Bridge crossings, fog crowding, and traveler mobility/luggage profile.
   - **Anti-Spam Hysteresis State Machine**: Transitions across `MONITORING → WATCH → AT_RISK → MISSED / SAFE / COMPLETED` with cooldowns and asymmetric thresholds so noisy updates don't flap alerts.
   - **Next Viable Services Finder**: Recommends onward corridor trains catchable even under pessimistic arrival + transfer times.
3. **Stale-Feed Watchdog Lambda (`fogmod-watchdog`)**: Triggered every 1 minute by **EventBridge Schedule** (`rate(1 minute)`). Detects silent telemetry blackouts near a passenger's transfer window and dispatches proactive **SNS** heads-ups even when *no* new packet arrives.
4. **DynamoDB (`FogModeJourneys`)**: Stores active journeys, latest telemetry snapshots, evaluation state, and SNS alert audit logs.
5. **Amazon SNS (`FogModeConnectionAlerts`)**: Delivers formatted connection alerts with miss probability, platform transfer breakdown, and recommended alternative trains.

---

## Quick Start (Local Mode)

```bash
npm install
npm run build
npm test
```

Start the local API / EventBridge / SNS emulator and web dashboard in two terminals:

```bash
# Terminal 1: API + EventBridge/SNS emulator on http://localhost:4000
npm run dev:api

# Terminal 2: React dashboard on http://localhost:5173
npm run dev:web
```

---

## Deploying Live to AWS

### 1. Prerequisites
- Install the [AWS CLI](https://aws.amazon.com/cli/) and configure credentials (`aws configure`, e.g. region `ap-south-1`).
- Ensure your `@fogmod/lambdas` bundles are built:

```bash
npm run build --workspace=@fogmod/core
npm run bundle --workspace=@fogmod/lambdas
```

### 2. Synthesize & Deploy CDK Stack
```bash
# One-time CDK bootstrap in your AWS account/region
npx --workspace=@fogmod/infra cdk bootstrap

# Deploy DynamoDB, EventBridge Bus + Watchdog Schedule, 4 Lambdas, HTTP API, and SNS Topic
# Optionally pass your email to subscribe directly to SNS alerts:
npx --workspace=@fogmod/infra cdk deploy -c alertEmail=you@example.com
```

Confirm the SNS subscription email in your inbox, copy the `FogModStack.ApiUrl` output, paste it into the dashboard's **Backend API URL** bar, and click **Connect**!
