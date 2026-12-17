"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/handlers/api.ts
var api_exports = {};
__export(api_exports, {
  handler: () => handler,
  routeRequest: () => routeRequest
});
module.exports = __toCommonJS(api_exports);
var import_node_fs = __toESM(require("node:fs"), 1);
var import_node_path = __toESM(require("node:path"), 1);

// ../core/dist/data.js
var STATIONS = {
  NDLS: {
    code: "NDLS",
    name: "New Delhi",
    city: "Delhi",
    platforms: 16,
    islandPairs: [
      [2, 3],
      [4, 5],
      [6, 7],
      [8, 9],
      [10, 11],
      [12, 13],
      [14, 15]
    ],
    fobClimbMinutes: 5.5,
    perPlatformGapMinutes: 0.9,
    fogCongestionFactor: 1.35,
    hasEscalators: true
  },
  ANVT: {
    code: "ANVT",
    name: "Anand Vihar Terminal",
    city: "Delhi",
    platforms: 7,
    islandPairs: [
      [2, 3],
      [4, 5],
      [6, 7]
    ],
    fobClimbMinutes: 4.5,
    perPlatformGapMinutes: 0.85,
    fogCongestionFactor: 1.25,
    hasEscalators: true
  },
  GZB: {
    code: "GZB",
    name: "Ghaziabad Junction",
    city: "Ghaziabad",
    platforms: 6,
    islandPairs: [
      [1, 2],
      [3, 4],
      [5, 6]
    ],
    fobClimbMinutes: 3.5,
    perPlatformGapMinutes: 0.75,
    fogCongestionFactor: 1.2,
    hasEscalators: false
  },
  CNB: {
    code: "CNB",
    name: "Kanpur Central",
    city: "Kanpur",
    platforms: 10,
    islandPairs: [
      [2, 3],
      [4, 5],
      [6, 7],
      [8, 9]
    ],
    fobClimbMinutes: 5,
    perPlatformGapMinutes: 0.95,
    fogCongestionFactor: 1.35,
    hasEscalators: true
  },
  PRYJ: {
    code: "PRYJ",
    name: "Prayagraj Junction",
    city: "Prayagraj",
    platforms: 10,
    islandPairs: [
      [2, 3],
      [4, 5],
      [7, 8]
    ],
    fobClimbMinutes: 4.8,
    perPlatformGapMinutes: 0.9,
    fogCongestionFactor: 1.3,
    hasEscalators: true
  },
  LKO: {
    code: "LKO",
    name: "Lucknow Charbagh",
    city: "Lucknow",
    platforms: 9,
    islandPairs: [
      [2, 3],
      [4, 5],
      [6, 7]
    ],
    fobClimbMinutes: 4.5,
    perPlatformGapMinutes: 0.85,
    fogCongestionFactor: 1.28,
    hasEscalators: true
  },
  AGC: {
    code: "AGC",
    name: "Agra Cantt",
    city: "Agra",
    platforms: 6,
    islandPairs: [
      [2, 3],
      [4, 5]
    ],
    fobClimbMinutes: 3.8,
    perPlatformGapMinutes: 0.8,
    fogCongestionFactor: 1.22,
    hasEscalators: true
  },
  UMB: {
    code: "UMB",
    name: "Ambala Cantt",
    city: "Ambala",
    platforms: 7,
    islandPairs: [
      [2, 3],
      [4, 5],
      [6, 7]
    ],
    fobClimbMinutes: 4,
    perPlatformGapMinutes: 0.8,
    fogCongestionFactor: 1.3,
    hasEscalators: false
  },
  BSB: {
    code: "BSB",
    name: "Varanasi Junction",
    city: "Varanasi",
    platforms: 9,
    islandPairs: [
      [2, 3],
      [4, 5],
      [6, 7]
    ],
    fobClimbMinutes: 4.6,
    perPlatformGapMinutes: 0.85,
    fogCongestionFactor: 1.3,
    hasEscalators: true
  },
  DDU: {
    code: "DDU",
    name: "Pt. DD Upadhyaya Jn",
    city: "Mughalsarai",
    platforms: 8,
    islandPairs: [
      [1, 2],
      [3, 4],
      [5, 6],
      [7, 8]
    ],
    fobClimbMinutes: 4.2,
    perPlatformGapMinutes: 0.85,
    fogCongestionFactor: 1.32,
    hasEscalators: false
  }
};
var STATION_LIST = Object.values(STATIONS);
var TRAIN_SERVICES = [
  // --- Feeder trains into CNB (Kanpur Central) & NDLS ---
  {
    trainNumber: "12004",
    trainName: "Lucknow Swarna Shatabdi",
    category: "Shatabdi",
    stops: [
      { stationCode: "NDLS", arrivalOffsetMinutes: null, departureOffsetMinutes: 370, defaultPlatform: 1 },
      { stationCode: "GZB", arrivalOffsetMinutes: 400, departureOffsetMinutes: 402, defaultPlatform: 2 },
      { stationCode: "CNB", arrivalOffsetMinutes: 675, departureOffsetMinutes: 680, defaultPlatform: 4 },
      { stationCode: "LKO", arrivalOffsetMinutes: 765, departureOffsetMinutes: null, defaultPlatform: 1 }
    ]
  },
  {
    trainNumber: "22436",
    trainName: "NDLS\u2013BSB Vande Bharat",
    category: "Vande Bharat",
    stops: [
      { stationCode: "NDLS", arrivalOffsetMinutes: null, departureOffsetMinutes: 360, defaultPlatform: 16 },
      { stationCode: "CNB", arrivalOffsetMinutes: 612, departureOffsetMinutes: 617, defaultPlatform: 1 },
      { stationCode: "PRYJ", arrivalOffsetMinutes: 728, departureOffsetMinutes: 730, defaultPlatform: 6 },
      { stationCode: "BSB", arrivalOffsetMinutes: 840, departureOffsetMinutes: null, defaultPlatform: 1 }
    ]
  },
  {
    trainNumber: "12418",
    trainName: "Prayagraj Express",
    category: "Superfast",
    stops: [
      { stationCode: "PRYJ", arrivalOffsetMinutes: null, departureOffsetMinutes: 1330, defaultPlatform: 1 },
      { stationCode: "CNB", arrivalOffsetMinutes: 1465, departureOffsetMinutes: 1470, defaultPlatform: 3 },
      { stationCode: "GZB", arrivalOffsetMinutes: 1805, departureOffsetMinutes: 1807, defaultPlatform: 4 },
      { stationCode: "NDLS", arrivalOffsetMinutes: 1845, departureOffsetMinutes: null, defaultPlatform: 12 }
    ]
  },
  {
    trainNumber: "12002",
    trainName: "Rani Kamalapati Shatabdi",
    category: "Shatabdi",
    stops: [
      { stationCode: "NDLS", arrivalOffsetMinutes: null, departureOffsetMinutes: 360, defaultPlatform: 2 },
      { stationCode: "AGC", arrivalOffsetMinutes: 475, departureOffsetMinutes: 480, defaultPlatform: 1 }
    ]
  },
  {
    trainNumber: "12420",
    trainName: "Gomti Express",
    category: "Superfast",
    stops: [
      { stationCode: "NDLS", arrivalOffsetMinutes: null, departureOffsetMinutes: 745, defaultPlatform: 9 },
      { stationCode: "GZB", arrivalOffsetMinutes: 785, departureOffsetMinutes: 787, defaultPlatform: 3 },
      { stationCode: "CNB", arrivalOffsetMinutes: 1120, departureOffsetMinutes: 1125, defaultPlatform: 8 },
      { stationCode: "LKO", arrivalOffsetMinutes: 1230, departureOffsetMinutes: null, defaultPlatform: 5 }
    ]
  },
  // --- Onward services from CNB -> PRYJ / BSB / LKO ---
  {
    trainNumber: "12452",
    trainName: "Shram Shakti Express",
    category: "Superfast",
    stops: [
      { stationCode: "NDLS", arrivalOffsetMinutes: null, departureOffsetMinutes: 1435, defaultPlatform: 7 },
      { stationCode: "CNB", arrivalOffsetMinutes: 1785, departureOffsetMinutes: null, defaultPlatform: 2 }
    ]
  },
  {
    trainNumber: "12302",
    trainName: "Howrah Rajdhani Express",
    category: "Rajdhani",
    stops: [
      { stationCode: "NDLS", arrivalOffsetMinutes: null, departureOffsetMinutes: 1010, defaultPlatform: 3 },
      { stationCode: "CNB", arrivalOffsetMinutes: 1295, departureOffsetMinutes: 1300, defaultPlatform: 2 },
      { stationCode: "PRYJ", arrivalOffsetMinutes: 1425, departureOffsetMinutes: 1427, defaultPlatform: 4 },
      { stationCode: "DDU", arrivalOffsetMinutes: 1550, departureOffsetMinutes: 1560, defaultPlatform: 2 }
    ]
  },
  {
    trainNumber: "14114",
    trainName: "Link / Sangam Express",
    category: "Express",
    stops: [
      { stationCode: "CNB", arrivalOffsetMinutes: 705, departureOffsetMinutes: 715, defaultPlatform: 9 },
      { stationCode: "PRYJ", arrivalOffsetMinutes: 865, departureOffsetMinutes: null, defaultPlatform: 5 }
    ]
  },
  {
    trainNumber: "22416",
    trainName: "Vande Bharat Afternoon",
    category: "Vande Bharat",
    stops: [
      { stationCode: "NDLS", arrivalOffsetMinutes: null, departureOffsetMinutes: 900, defaultPlatform: 15 },
      { stationCode: "CNB", arrivalOffsetMinutes: 1145, departureOffsetMinutes: 1150, defaultPlatform: 1 },
      { stationCode: "PRYJ", arrivalOffsetMinutes: 1265, departureOffsetMinutes: 1267, defaultPlatform: 3 },
      { stationCode: "BSB", arrivalOffsetMinutes: 1380, departureOffsetMinutes: null, defaultPlatform: 2 }
    ]
  },
  {
    trainNumber: "14164",
    trainName: "Sangam Express",
    category: "Express",
    stops: [
      { stationCode: "CNB", arrivalOffsetMinutes: 765, departureOffsetMinutes: 775, defaultPlatform: 6 },
      { stationCode: "PRYJ", arrivalOffsetMinutes: 930, departureOffsetMinutes: null, defaultPlatform: 8 }
    ]
  },
  {
    trainNumber: "12560",
    trainName: "Shiv Ganga Express",
    category: "Superfast",
    stops: [
      { stationCode: "NDLS", arrivalOffsetMinutes: null, departureOffsetMinutes: 1205, defaultPlatform: 11 },
      { stationCode: "CNB", arrivalOffsetMinutes: 1500, departureOffsetMinutes: 1505, defaultPlatform: 5 },
      { stationCode: "PRYJ", arrivalOffsetMinutes: 1625, departureOffsetMinutes: 1630, defaultPlatform: 2 },
      { stationCode: "BSB", arrivalOffsetMinutes: 1760, departureOffsetMinutes: null, defaultPlatform: 4 }
    ]
  },
  {
    trainNumber: "12180",
    trainName: "Agra\u2013Lucknow Intercity",
    category: "Superfast",
    stops: [
      { stationCode: "AGC", arrivalOffsetMinutes: null, departureOffsetMinutes: 390, defaultPlatform: 2 },
      { stationCode: "CNB", arrivalOffsetMinutes: 645, departureOffsetMinutes: 650, defaultPlatform: 7 },
      { stationCode: "LKO", arrivalOffsetMinutes: 745, departureOffsetMinutes: null, defaultPlatform: 3 }
    ]
  },
  {
    trainNumber: "64206",
    trainName: "CNB\u2013LKO Winter MEMU",
    category: "MEMU",
    stops: [
      { stationCode: "CNB", arrivalOffsetMinutes: null, departureOffsetMinutes: 720, defaultPlatform: 10 },
      { stationCode: "LKO", arrivalOffsetMinutes: 825, departureOffsetMinutes: null, defaultPlatform: 8 }
    ]
  },
  {
    trainNumber: "12104",
    trainName: "Lucknow\u2013Pune SF Special",
    category: "Superfast",
    stops: [
      { stationCode: "LKO", arrivalOffsetMinutes: null, departureOffsetMinutes: 810, defaultPlatform: 2 },
      { stationCode: "CNB", arrivalOffsetMinutes: 895, departureOffsetMinutes: 905, defaultPlatform: 4 }
    ]
  },
  {
    trainNumber: "12554",
    trainName: "Vaishali Superfast",
    category: "Superfast",
    stops: [
      { stationCode: "NDLS", arrivalOffsetMinutes: null, departureOffsetMinutes: 1240, defaultPlatform: 13 },
      { stationCode: "GZB", arrivalOffsetMinutes: 1278, departureOffsetMinutes: 1280, defaultPlatform: 1 },
      { stationCode: "CNB", arrivalOffsetMinutes: 1595, departureOffsetMinutes: 1600, defaultPlatform: 3 },
      { stationCode: "LKO", arrivalOffsetMinutes: 1700, departureOffsetMinutes: null, defaultPlatform: 6 }
    ]
  },
  {
    trainNumber: "15004",
    trainName: "Chauri Chaura Express",
    category: "Express",
    stops: [
      { stationCode: "CNB", arrivalOffsetMinutes: null, departureOffsetMinutes: 850, defaultPlatform: 8 },
      { stationCode: "PRYJ", arrivalOffsetMinutes: 1015, departureOffsetMinutes: 1025, defaultPlatform: 7 },
      { stationCode: "BSB", arrivalOffsetMinutes: 1170, departureOffsetMinutes: null, defaultPlatform: 5 }
    ]
  },
  {
    trainNumber: "20802",
    trainName: "Magadh Express",
    category: "Superfast",
    stops: [
      { stationCode: "NDLS", arrivalOffsetMinutes: null, departureOffsetMinutes: 1265, defaultPlatform: 10 },
      { stationCode: "CNB", arrivalOffsetMinutes: 1585, departureOffsetMinutes: 1590, defaultPlatform: 7 },
      { stationCode: "PRYJ", arrivalOffsetMinutes: 1715, departureOffsetMinutes: 1720, defaultPlatform: 4 },
      { stationCode: "DDU", arrivalOffsetMinutes: 1845, departureOffsetMinutes: null, defaultPlatform: 3 }
    ]
  },
  // --- NDLS / UMB / AGC corridor services ---
  {
    trainNumber: "12011",
    trainName: "Kalka Shatabdi Express",
    category: "Shatabdi",
    stops: [
      { stationCode: "NDLS", arrivalOffsetMinutes: null, departureOffsetMinutes: 460, defaultPlatform: 1 },
      { stationCode: "UMB", arrivalOffsetMinutes: 615, departureOffsetMinutes: null, defaultPlatform: 2 }
    ]
  },
  {
    trainNumber: "12045",
    trainName: "Chandigarh Shatabdi",
    category: "Shatabdi",
    stops: [
      { stationCode: "NDLS", arrivalOffsetMinutes: null, departureOffsetMinutes: 1155, defaultPlatform: 3 },
      { stationCode: "UMB", arrivalOffsetMinutes: 1310, departureOffsetMinutes: null, defaultPlatform: 4 }
    ]
  },
  {
    trainNumber: "12925",
    trainName: "Paschim Express",
    category: "Superfast",
    stops: [
      { stationCode: "NDLS", arrivalOffsetMinutes: 640, departureOffsetMinutes: 665, defaultPlatform: 14 },
      { stationCode: "UMB", arrivalOffsetMinutes: 865, departureOffsetMinutes: null, defaultPlatform: 6 }
    ]
  },
  {
    trainNumber: "12057",
    trainName: "Jan Shatabdi Express",
    category: "Shatabdi",
    stops: [
      { stationCode: "NDLS", arrivalOffsetMinutes: null, departureOffsetMinutes: 875, defaultPlatform: 5 },
      { stationCode: "UMB", arrivalOffsetMinutes: 1050, departureOffsetMinutes: null, defaultPlatform: 1 }
    ]
  },
  {
    trainNumber: "22447",
    trainName: "Amb Andaura Vande Bharat",
    category: "Vande Bharat",
    stops: [
      { stationCode: "NDLS", arrivalOffsetMinutes: null, departureOffsetMinutes: 350, defaultPlatform: 16 },
      { stationCode: "UMB", arrivalOffsetMinutes: 485, departureOffsetMinutes: null, defaultPlatform: 3 }
    ]
  },
  {
    trainNumber: "12497",
    trainName: "Shane Punjab Express",
    category: "Superfast",
    stops: [
      { stationCode: "NDLS", arrivalOffsetMinutes: null, departureOffsetMinutes: 400, defaultPlatform: 8 },
      { stationCode: "UMB", arrivalOffsetMinutes: 585, departureOffsetMinutes: null, defaultPlatform: 5 }
    ]
  },
  {
    trainNumber: "14217",
    trainName: "Unchahar Express",
    category: "Express",
    stops: [
      { stationCode: "PRYJ", arrivalOffsetMinutes: null, departureOffsetMinutes: 840, defaultPlatform: 9 },
      { stationCode: "CNB", arrivalOffsetMinutes: 1005, departureOffsetMinutes: 1015, defaultPlatform: 6 },
      { stationCode: "GZB", arrivalOffsetMinutes: 1380, departureOffsetMinutes: 1382, defaultPlatform: 2 },
      { stationCode: "NDLS", arrivalOffsetMinutes: 1425, departureOffsetMinutes: null, defaultPlatform: 11 },
      { stationCode: "UMB", arrivalOffsetMinutes: 1630, departureOffsetMinutes: null, defaultPlatform: 4 }
    ]
  }
];
function formatOffsetTime(baseDayIso, offsetMinutes) {
  const dayStart = new Date(baseDayIso);
  dayStart.setUTCHours(0, 0, 0, 0);
  const ms = dayStart.getTime() + (offsetMinutes - 330) * 6e4;
  return new Date(ms).toISOString();
}

// ../core/dist/engine.js
var MOBILITY_MULTIPLIERS = {
  standard: 1,
  heavy_luggage: 1.35,
  elderly_accessible: 1.7
};
var FOG_CROWD_PENALTY_MIN = {
  clear: 0,
  moderate: 1.5,
  dense: 3,
  severe: 4.5
};
var FOG_DRIFT_PER_MIN = {
  clear: 0.03,
  moderate: 0.14,
  dense: 0.28,
  severe: 0.42
};
var FOG_SPREAD_FACTOR = {
  clear: 1.2,
  moderate: 2.1,
  dense: 3.2,
  severe: 4.4
};
var DEFAULT_STATION = {
  code: "CUSTOM",
  name: "Junction Station",
  city: "Corridor",
  platforms: 8,
  islandPairs: [
    [2, 3],
    [4, 5],
    [6, 7]
  ],
  fobClimbMinutes: 4.5,
  perPlatformGapMinutes: 0.85,
  fogCongestionFactor: 1.25,
  hasEscalators: true
};
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
function round1(value) {
  return Math.round(value * 10) / 10;
}
function addMinutesIso(iso, minutes) {
  return new Date(new Date(iso).getTime() + minutes * 6e4).toISOString();
}
function diffMinutes(laterIso, earlierIso) {
  return (new Date(laterIso).getTime() - new Date(earlierIso).getTime()) / 6e4;
}
function formatIstTime(iso) {
  const istMs = new Date(iso).getTime() + 330 * 6e4;
  const d = new Date(istMs);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm} IST`;
}
function getStationProfile(stationCode) {
  return STATIONS[stationCode.toUpperCase()] ?? { ...DEFAULT_STATION, code: stationCode.toUpperCase() };
}
function computeTransferEstimate(stationCode, leg1Platform, leg2Platform, mobilityProfile = "standard", fogSeverity = "moderate") {
  const station = getStationProfile(stationCode);
  const mobilityMultiplier = MOBILITY_MULTIPLIERS[mobilityProfile];
  const fogCrowdPenaltyMinutes = round1(FOG_CROWD_PENALTY_MIN[fogSeverity] * station.fogCongestionFactor);
  const p1 = leg1Platform ?? null;
  const p2 = leg2Platform ?? null;
  const platformUnknown = p1 === null || p2 === null;
  const samePlatform = !platformUnknown && p1 === p2;
  const sameIsland = !platformUnknown && !samePlatform && station.islandPairs.some(([a, b]) => a === p1 && b === p2 || a === p2 && b === p1);
  let platformGap = 0;
  let baseWalkMinutes = 2;
  let bridgePenaltyMinutes = 0;
  let unknownSpread = 0;
  if (samePlatform) {
    platformGap = 0;
    baseWalkMinutes = 1.8;
    bridgePenaltyMinutes = 0;
  } else if (sameIsland) {
    platformGap = 1;
    baseWalkMinutes = 2.8;
    bridgePenaltyMinutes = 0;
  } else if (platformUnknown) {
    platformGap = Math.max(2, Math.ceil(station.platforms * 0.4));
    baseWalkMinutes = 2.5 + platformGap * station.perPlatformGapMinutes;
    bridgePenaltyMinutes = station.fobClimbMinutes;
    unknownSpread = 4.5;
  } else {
    platformGap = Math.abs(p1 - p2);
    baseWalkMinutes = 2.2 + platformGap * station.perPlatformGapMinutes;
    bridgePenaltyMinutes = station.fobClimbMinutes;
  }
  const rawExpected = (baseWalkMinutes + bridgePenaltyMinutes) * mobilityMultiplier + fogCrowdPenaltyMinutes;
  const expectedMinutes = round1(rawExpected);
  const minMinutes = round1(Math.max(1.5, (baseWalkMinutes * 0.8 + bridgePenaltyMinutes * 0.75) * mobilityMultiplier));
  const p90Minutes = round1(rawExpected * (samePlatform ? 1.25 : 1.32) + unknownSpread + (fogSeverity === "severe" ? 2 : 0.8));
  return {
    minMinutes,
    expectedMinutes,
    p90Minutes,
    breakdown: {
      samePlatform,
      sameIsland,
      platformUnknown,
      leg1Platform: p1,
      leg2Platform: p2,
      platformGap,
      baseWalkMinutes: round1(baseWalkMinutes),
      bridgePenaltyMinutes: round1(bridgePenaltyMinutes),
      mobilityMultiplier,
      fogCrowdPenaltyMinutes
    }
  };
}
function shouldAcceptTelemetry(existingHistory, incoming) {
  const sameTrain = existingHistory.filter((item) => item.trainNumber === incoming.trainNumber);
  if (sameTrain.length === 0) {
    return { accept: true, reason: "First observation for train" };
  }
  if (incoming.sequenceId !== void 0 && sameTrain.some((item) => item.sequenceId === incoming.sequenceId)) {
    return { accept: false, reason: `Duplicate sequenceId ${incoming.sequenceId}` };
  }
  const newestTime = sameTrain.reduce((max, item) => {
    const t = new Date(item.observedAt).getTime();
    return t > max ? t : max;
  }, 0);
  const incomingTime = new Date(incoming.observedAt).getTime();
  if (incomingTime < newestTime) {
    return {
      accept: false,
      reason: `Out-of-order stale packet (${incoming.observedAt} older than newest ${new Date(newestTime).toISOString()})`
    };
  }
  return { accept: true, reason: "Fresher observation accepted" };
}
function computeArrivalUncertainty(scheduledArrivalIso, latestTelemetry, nowIso) {
  const nowMs = new Date(nowIso).getTime();
  const scheduledMs = new Date(scheduledArrivalIso).getTime();
  const minutesToScheduled = (scheduledMs - nowMs) / 6e4;
  const fogSeverity = latestTelemetry?.fogSeverity ?? "moderate";
  const reportedDelayMinutes = latestTelemetry?.reportedDelayMinutes ?? 0;
  const confidence = clamp(latestTelemetry?.confidence ?? (latestTelemetry ? 0.8 : 0.45), 0.1, 1);
  let stalenessMinutes = 0;
  if (latestTelemetry) {
    stalenessMinutes = Math.max(0, (nowMs - new Date(latestTelemetry.observedAt).getTime()) / 6e4);
  } else if (minutesToScheduled <= 120) {
    stalenessMinutes = Math.max(10, Math.min(45, 120 - minutesToScheduled));
  }
  const staleBeyondGrace = Math.max(0, stalenessMinutes - 5);
  const velocity = latestTelemetry?.delayVelocityMinPerHour ?? 0;
  const velocityDrift = velocity > 0 ? Math.min(20, velocity / 60 * Math.min(stalenessMinutes, 45)) : Math.max(-5, velocity / 60 * Math.min(stalenessMinutes, 15));
  const fogDrift = Math.min(35, staleBeyondGrace * FOG_DRIFT_PER_MIN[fogSeverity]);
  const projectedDriftMinutes = round1(Math.max(-5, fogDrift + velocityDrift));
  const uncertaintyMinutes = round1(Math.max(2.5, Math.sqrt(Math.max(1, stalenessMinutes)) * FOG_SPREAD_FACTOR[fogSeverity] + (1 - confidence) * 10));
  const totalExpectedDelay = reportedDelayMinutes + projectedDriftMinutes;
  const expected = addMinutesIso(scheduledArrivalIso, totalExpectedDelay);
  const optimistic = addMinutesIso(expected, -Math.min(uncertaintyMinutes * 0.55, Math.max(2, totalExpectedDelay * 0.25 + 3)));
  const pessimistic = addMinutesIso(expected, uncertaintyMinutes);
  return {
    scheduled: scheduledArrivalIso,
    expected,
    optimistic,
    pessimistic,
    reportedDelayMinutes: round1(reportedDelayMinutes),
    projectedDriftMinutes,
    uncertaintyMinutes,
    stalenessMinutes: round1(stalenessMinutes),
    fogSeverity
  };
}
function findAlternativeServices(transferStation, destinationStation, originalLeg2TrainNumber, expectedArrivalIso, pessimisticArrivalIso, expectedTransferMinutes, fogSeverity) {
  const baselineDayIso = expectedArrivalIso;
  const earliestExpectedCatchMs = new Date(expectedArrivalIso).getTime() + expectedTransferMinutes * 6e4;
  const earliestPessimisticCatchMs = new Date(pessimisticArrivalIso).getTime() + expectedTransferMinutes * 6e4;
  const corridorFogDelay = fogSeverity === "severe" ? 22 : fogSeverity === "dense" ? 14 : fogSeverity === "moderate" ? 6 : 0;
  const candidates = [];
  for (const service of TRAIN_SERVICES) {
    if (service.trainNumber === originalLeg2TrainNumber)
      continue;
    const boardIdx = service.stops.findIndex((s) => s.stationCode === transferStation);
    const alightIdx = service.stops.findIndex((s) => s.stationCode === destinationStation);
    if (boardIdx === -1 || alightIdx === -1 || alightIdx <= boardIdx)
      continue;
    const boardStop = service.stops[boardIdx];
    const alightStop = service.stops[alightIdx];
    const depOffset = boardStop.departureOffsetMinutes ?? boardStop.arrivalOffsetMinutes;
    const arrOffset = alightStop.arrivalOffsetMinutes ?? alightStop.departureOffsetMinutes;
    if (depOffset === null || arrOffset === null)
      continue;
    for (const dayShift of [0, 1440]) {
      const scheduledDeparture = formatOffsetTime(baselineDayIso, depOffset + dayShift);
      const scheduledArrival = formatOffsetTime(baselineDayIso, arrOffset + dayShift);
      const estimatedDeparture = addMinutesIso(scheduledDeparture, corridorFogDelay);
      const estDepMs = new Date(estimatedDeparture).getTime();
      const bufferAfterExpectedMinutes = round1((estDepMs - earliestExpectedCatchMs) / 6e4);
      const bufferAfterPessimisticMinutes = round1((estDepMs - earliestPessimisticCatchMs) / 6e4);
      if (bufferAfterExpectedMinutes >= -2 && bufferAfterExpectedMinutes <= 720) {
        let feasibility = "BACKUP_ONLY";
        if (bufferAfterPessimisticMinutes >= 12) {
          feasibility = "COMFORTABLE";
        } else if (bufferAfterExpectedMinutes >= 6) {
          feasibility = "TIGHT";
        }
        candidates.push({
          trainNumber: service.trainNumber,
          trainName: service.trainName,
          category: service.category,
          fromStation: transferStation,
          toStation: destinationStation,
          scheduledDeparture,
          estimatedDeparture,
          scheduledArrival,
          platform: boardStop.defaultPlatform,
          bufferAfterExpectedMinutes,
          bufferAfterPessimisticMinutes,
          feasibility,
          fogDelayMinutes: corridorFogDelay
        });
      }
    }
  }
  return candidates.sort((a, b) => new Date(a.estimatedDeparture).getTime() - new Date(b.estimatedDeparture).getTime()).slice(0, 4);
}
function evaluateConnection(journey, nowIso = (/* @__PURE__ */ new Date()).toISOString(), options = {}) {
  const cooldownMinutes = options.cooldownMinutes ?? 15;
  const previousState = journey.alertState;
  const arrival = computeArrivalUncertainty(journey.leg1.scheduledTime, journey.leg1LatestTelemetry, nowIso);
  const leg1Platform = journey.leg1LatestTelemetry?.platform ?? journey.leg1.expectedPlatform ?? null;
  const leg2Platform = journey.leg2LatestTelemetry?.platform ?? journey.leg2.expectedPlatform ?? null;
  const transfer = computeTransferEstimate(journey.transferStation, leg1Platform, leg2Platform, journey.mobilityProfile, arrival.fogSeverity);
  const leg2Delay = Math.max(0, journey.leg2LatestTelemetry?.reportedDelayMinutes ?? 0);
  const leg2EstimatedDeparture = addMinutesIso(journey.leg2.scheduledTime, leg2Delay);
  const expectedSlack = round1(diffMinutes(leg2EstimatedDeparture, arrival.expected) - transfer.expectedMinutes);
  const pessimisticSlack = round1(diffMinutes(leg2EstimatedDeparture, arrival.pessimistic) - transfer.p90Minutes);
  const optimisticSlack = round1(diffMinutes(leg2EstimatedDeparture, arrival.optimistic) - transfer.minMinutes);
  const arrivalSpread = Math.max(2, diffMinutes(arrival.pessimistic, arrival.expected) / 1.28);
  const transferSpread = Math.max(1.5, (transfer.p90Minutes - transfer.expectedMinutes) / 1.28);
  const combinedSigma = Math.sqrt(arrivalSpread ** 2 + transferSpread ** 2);
  const z = expectedSlack / combinedSigma;
  const missProbability = round1(clamp(1 / (1 + Math.exp(1.65 * z)), 0.01, 0.99));
  const minutesToScheduledArrival = diffMinutes(journey.leg1.scheduledTime, nowIso);
  const minutesPastLeg2Departure = diffMinutes(nowIso, leg2EstimatedDeparture);
  const isTelemetryStale = arrival.stalenessMinutes >= 15;
  let nextState = previousState;
  const factors = [];
  if (journey.leg1LatestTelemetry?.arrivedAtTransfer) {
    const actualSlack = round1(diffMinutes(leg2EstimatedDeparture, journey.leg1LatestTelemetry.observedAt) - transfer.minMinutes);
    if (actualSlack >= 0) {
      nextState = "COMPLETED";
      factors.push(`Leg 1 arrived at ${journey.transferStation}; ${actualSlack} min available after minimum transfer (${transfer.minMinutes} min).`);
    } else {
      nextState = "MISSED";
      factors.push(`Leg 1 arrived after Leg 2 cut-off (${Math.abs(actualSlack)} min short of ${transfer.minMinutes} min minimum transfer).`);
    }
  } else if (minutesPastLeg2Departure > 8) {
    nextState = "MISSED";
    factors.push(`Leg 2 (${journey.leg2.trainNumber}) has already departed.`);
  } else {
    const wasAtRisk = previousState === "AT_RISK";
    const wasWatch = previousState === "WATCH";
    if (missProbability >= (wasAtRisk ? 0.45 : 0.65) || expectedSlack < (wasAtRisk ? 2 : 0)) {
      nextState = "AT_RISK";
    } else if (missProbability >= (wasWatch ? 0.22 : 0.35) || pessimisticSlack < 4 || isTelemetryStale && minutesToScheduledArrival <= 90 && optimisticSlack < 28) {
      nextState = "WATCH";
    } else if (pessimisticSlack >= 18 && !isTelemetryStale && missProbability <= 0.15) {
      nextState = "SAFE";
    } else {
      nextState = "MONITORING";
    }
  }
  if (arrival.reportedDelayMinutes > 0) {
    factors.push(`Leg 1 running ${arrival.reportedDelayMinutes} min late.`);
  }
  if (isTelemetryStale) {
    factors.push(`Patchy feed: no train update for ${arrival.stalenessMinutes} min (+${arrival.projectedDriftMinutes} min fog drift, \xB1${arrival.uncertaintyMinutes} min uncertainty).`);
  }
  if (transfer.breakdown.platformUnknown) {
    factors.push(`Platform unconfirmed at ${journey.transferStation}: budgeting ${transfer.expectedMinutes}\u2013${transfer.p90Minutes} min transfer.`);
  } else if (transfer.breakdown.samePlatform) {
    factors.push(`Same-platform transfer (PF ${leg1Platform}): fast ${transfer.expectedMinutes} min buffer.`);
  } else {
    factors.push(`Platform change PF ${leg1Platform} \u2192 PF ${leg2Platform} (${transfer.breakdown.sameIsland ? "same island" : "FOB crossing"}): ${transfer.expectedMinutes} min expected (${transfer.p90Minutes} min p90).`);
  }
  if (leg2Delay > 0) {
    factors.push(`Leg 2 (${journey.leg2.trainNumber}) is also delayed by ${leg2Delay} min, helping your margin.`);
  }
  const recommendedAlternatives = findAlternativeServices(journey.transferStation, journey.leg2.toStation, journey.leg2.trainNumber, arrival.expected, arrival.pessimistic, transfer.expectedMinutes, arrival.fogSeverity);
  const minutesSinceLastAlert = journey.lastAlertedAt ? diffMinutes(nowIso, journey.lastAlertedAt) : Infinity;
  const cooldownElapsed = minutesSinceLastAlert >= cooldownMinutes;
  const prevEval = journey.latestEvaluation;
  const slackDroppedSharply = prevEval !== void 0 && expectedSlack <= prevEval.marginMinutes.expected - 7;
  const platformSwappedWorse = prevEval !== void 0 && transfer.expectedMinutes >= prevEval.transferEstimate.expectedMinutes + 4;
  let shouldNotifySns = false;
  let notificationType = "NONE";
  let notificationReason = "State stable or within safe margin; no SNS alert needed.";
  if (nextState === "MISSED" && previousState !== "MISSED") {
    shouldNotifySns = true;
    notificationType = "MISSED_CONNECTION";
    notificationReason = `Connection missed at ${journey.transferStation}; sending next available services.`;
  } else if (nextState === "AT_RISK") {
    if (previousState !== "AT_RISK") {
      shouldNotifySns = true;
      notificationType = "AT_RISK_ALERT";
      notificationReason = `Connection moved to AT_RISK (${Math.round(missProbability * 100)}% miss risk, ${expectedSlack} min expected slack).`;
    } else if (platformSwappedWorse && cooldownElapsed) {
      shouldNotifySns = true;
      notificationType = "PLATFORM_CHANGE_ESCALATION";
      notificationReason = `Platform change increased transfer time to ${transfer.expectedMinutes} min while AT_RISK.`;
    } else if (slackDroppedSharply && cooldownElapsed) {
      shouldNotifySns = true;
      notificationType = "AT_RISK_ALERT";
      notificationReason = `Expected margin deteriorated sharply to ${expectedSlack} min.`;
    } else {
      notificationReason = `Already AT_RISK (cooldown ${Math.max(0, Math.round(cooldownMinutes - minutesSinceLastAlert))} min remaining); suppressing duplicate SNS.`;
    }
  } else if (nextState === "WATCH" && isTelemetryStale && minutesToScheduledArrival <= 90 && (previousState !== "WATCH" || minutesSinceLastAlert >= 20)) {
    shouldNotifySns = true;
    notificationType = "STALE_BLACKOUT_HEADSUP";
    notificationReason = `Telemetry blackout (${arrival.stalenessMinutes} min stale) near transfer window; sending proactive Fog Mode heads-up.`;
  } else if ((nextState === "SAFE" || nextState === "COMPLETED") && (previousState === "AT_RISK" || previousState === "WATCH")) {
    shouldNotifySns = true;
    notificationType = "RECOVERY_SAFE";
    notificationReason = `Connection recovered to ${nextState} (${expectedSlack} min slack).`;
  }
  const topAlt = recommendedAlternatives[0];
  const altSnippet = topAlt ? ` Next viable service: ${topAlt.trainNumber} ${topAlt.trainName} (dep ${formatIstTime(topAlt.estimatedDeparture)}, PF ${topAlt.platform}).` : "";
  const summary = `[${nextState}] ${Math.round(missProbability * 100)}% miss risk \u2022 Expected slack ${expectedSlack} min (worst-case ${pessimisticSlack} min) \u2022 Transfer ${transfer.expectedMinutes} min at ${journey.transferStation}.${altSnippet}`;
  return {
    evaluatedAt: nowIso,
    previousState,
    nextState,
    missProbability,
    stalenessMinutes: arrival.stalenessMinutes,
    isTelemetryStale,
    fogSeverity: arrival.fogSeverity,
    arrivalEstimate: {
      scheduled: arrival.scheduled,
      expected: arrival.expected,
      optimistic: arrival.optimistic,
      pessimistic: arrival.pessimistic,
      reportedDelayMinutes: arrival.reportedDelayMinutes,
      projectedDriftMinutes: arrival.projectedDriftMinutes,
      uncertaintyMinutes: arrival.uncertaintyMinutes
    },
    leg2Estimate: {
      scheduledDeparture: journey.leg2.scheduledTime,
      estimatedDeparture: leg2EstimatedDeparture,
      reportedDelayMinutes: round1(leg2Delay)
    },
    transferEstimate: transfer,
    marginMinutes: {
      optimistic: optimisticSlack,
      expected: expectedSlack,
      pessimistic: pessimisticSlack
    },
    shouldNotifySns,
    notificationType,
    notificationReason,
    recommendedAlternatives,
    summary,
    factors
  };
}

// src/bus.ts
var import_client_eventbridge = require("@aws-sdk/client-eventbridge");
var AwsEventBridgePublisher = class {
  client;
  eventBusName;
  constructor(eventBusName, client) {
    this.eventBusName = eventBusName;
    this.client = client ?? new import_client_eventbridge.EventBridgeClient({});
  }
  async publishTelemetryReceived(detail) {
    await this.client.send(
      new import_client_eventbridge.PutEventsCommand({
        Entries: [
          {
            EventBusName: this.eventBusName,
            Source: "fogmod.telemetry",
            DetailType: "TrainTelemetryReceived",
            Detail: JSON.stringify(detail)
          }
        ]
      })
    );
  }
};
var LocalEventBridgePublisher = class {
  onEvent;
  constructor(onEvent) {
    this.onEvent = onEvent;
  }
  async publishTelemetryReceived(detail) {
    await this.onEvent(detail);
  }
};

// src/notifier.ts
var import_client_sns = require("@aws-sdk/client-sns");
function formatSnsMessage(journey, evaluation) {
  const subject = `[Fog Mode: ${evaluation.nextState}] ${journey.leg1.trainNumber} -> ${journey.leg2.trainNumber} at ${journey.transferStation}`;
  const alts = evaluation.recommendedAlternatives.slice(0, 3).map(
    (alt, idx) => `${idx + 1}. ${alt.trainNumber} ${alt.trainName} | Est Dep ${formatIstTime(alt.estimatedDeparture)} | PF ${alt.platform} | Buffer +${alt.bufferAfterExpectedMinutes} min (${alt.feasibility})`
  ).join("\n");
  const body = [
    `Fog Mode Connection Alert for ${journey.passengerName}`,
    `Route: ${journey.leg1.fromStation} -> ${journey.transferStation} -> ${journey.leg2.toStation}`,
    `Status: ${evaluation.previousState} -> ${evaluation.nextState} (${evaluation.notificationType})`,
    `Miss Risk: ${Math.round(evaluation.missProbability * 100)}%`,
    `Reason: ${evaluation.notificationReason}`,
    ``,
    `Leg 1 (${journey.leg1.trainNumber}): Reported delay ${evaluation.arrivalEstimate.reportedDelayMinutes}m + Fog drift ${evaluation.arrivalEstimate.projectedDriftMinutes}m (\xB1${evaluation.arrivalEstimate.uncertaintyMinutes}m uncertainty; feed ${evaluation.stalenessMinutes}m old)`,
    `Transfer at ${journey.transferStation}: PF ${evaluation.transferEstimate.breakdown.leg1Platform ?? "?"} -> PF ${evaluation.transferEstimate.breakdown.leg2Platform ?? "?"} = ${evaluation.transferEstimate.expectedMinutes}m expected (${evaluation.transferEstimate.p90Minutes}m p90)`,
    `Margin: Expected ${evaluation.marginMinutes.expected}m | Worst-case ${evaluation.marginMinutes.pessimistic}m`,
    ``,
    alts ? `Next Viable Onward Services:
${alts}` : `No immediate onward services found in corridor window.`
  ].join("\n");
  return { subject: subject.slice(0, 100), body };
}
var AwsSnsAlertNotifier = class {
  client;
  topicArn;
  constructor(topicArn, client) {
    this.topicArn = topicArn;
    this.client = client ?? new import_client_sns.SNSClient({});
  }
  async sendConnectionAlert(journey, evaluation) {
    const { subject, body } = formatSnsMessage(journey, evaluation);
    const res = await this.client.send(
      new import_client_sns.PublishCommand({
        TopicArn: this.topicArn,
        Subject: subject,
        Message: body,
        MessageAttributes: {
          journeyId: { DataType: "String", StringValue: journey.journeyId },
          alertState: { DataType: "String", StringValue: evaluation.nextState },
          transferStation: { DataType: "String", StringValue: journey.transferStation }
        }
      })
    );
    return {
      delivered: true,
      channel: "SNS",
      messageId: res.MessageId,
      formattedMessage: body
    };
  }
};
var LocalSnsSimulatorNotifier = class {
  async sendConnectionAlert(journey, evaluation) {
    const { subject, body } = formatSnsMessage(journey, evaluation);
    console.log(`[SNS-SIMULATED] ${subject}
${body}
---`);
    return {
      delivered: true,
      channel: "SNS",
      messageId: `sim-${Date.now()}`,
      formattedMessage: body
    };
  }
};

// src/services/fogmod-service.ts
var FogModeService = class {
  constructor(store, bus, notifier) {
    this.store = store;
    this.bus = bus;
    this.notifier = notifier;
  }
  async createJourney(req, nowIso = (/* @__PURE__ */ new Date()).toISOString()) {
    const journeyId = `j-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const initialTelemetry = req.initialDelayMinutes !== void 0 || req.initialFogSeverity !== void 0 ? {
      trainNumber: req.leg1.trainNumber,
      observedAt: nowIso,
      reportedDelayMinutes: req.initialDelayMinutes ?? 0,
      delayVelocityMinPerHour: (req.initialDelayMinutes ?? 0) > 10 ? 12 : 0,
      fogSeverity: req.initialFogSeverity ?? "moderate",
      platform: req.leg1.expectedPlatform ?? null,
      confidence: 0.85,
      source: "ntes_feed",
      sequenceId: Date.now(),
      note: "Initial journey baseline telemetry"
    } : void 0;
    const journey = {
      journeyId,
      passengerName: req.passengerName.trim() || "Traveler",
      contactEmail: req.contactEmail?.trim() || void 0,
      contactPhone: req.contactPhone?.trim() || void 0,
      transferStation: req.transferStation.toUpperCase(),
      mobilityProfile: req.mobilityProfile ?? "standard",
      leg1: {
        ...req.leg1,
        fromStation: req.leg1.fromStation.toUpperCase(),
        toStation: req.leg1.toStation.toUpperCase()
      },
      leg2: {
        ...req.leg2,
        fromStation: req.leg2.fromStation.toUpperCase(),
        toStation: req.leg2.toStation.toUpperCase()
      },
      alertState: "MONITORING",
      createdAt: nowIso,
      updatedAt: nowIso,
      leg1LatestTelemetry: initialTelemetry,
      telemetryHistory: initialTelemetry ? [initialTelemetry] : [],
      alertHistory: [],
      decisionHistory: []
    };
    const evaluation = evaluateConnection(journey, nowIso);
    journey.alertState = evaluation.nextState;
    journey.latestEvaluation = evaluation;
    if (evaluation.shouldNotifySns) {
      await this.dispatchSnsAndRecord(journey, evaluation, nowIso);
    } else {
      this.recordDecision(journey, evaluation, nowIso);
    }
    return this.store.createJourney(journey);
  }
  async ingestTelemetry(observation, targetJourneyId, nowIso = (/* @__PURE__ */ new Date()).toISOString()) {
    const candidates = targetJourneyId ? [await this.store.getJourney(targetJourneyId)].filter((j) => j !== null) : await this.store.findJourneysByTrain(observation.trainNumber);
    let accepted = 0;
    const rejected = [];
    for (const journey of candidates) {
      const check = shouldAcceptTelemetry(journey.telemetryHistory, observation);
      if (!check.accept) {
        rejected.push({ journeyId: journey.journeyId, reason: check.reason });
        const entry = {
          id: `dec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
          timestamp: nowIso,
          state: journey.alertState,
          action: "PACKET_REJECTED",
          missProbability: journey.latestEvaluation?.missProbability ?? 0,
          expectedSlackMinutes: journey.latestEvaluation?.marginMinutes.expected ?? 0,
          stalenessMinutes: journey.latestEvaluation?.stalenessMinutes ?? 0,
          reason: check.reason
        };
        journey.decisionHistory = [entry, ...journey.decisionHistory ?? []].slice(0, 20);
        await this.store.updateJourney(journey);
        continue;
      }
      accepted++;
    }
    if (accepted > 0) {
      await this.bus.publishTelemetryReceived({
        observation,
        journeyId: targetJourneyId,
        receivedAt: nowIso
      });
    }
    return { accepted, rejected, eventDispatched: accepted > 0 };
  }
  async processTelemetryEvent(detail, nowIso = (/* @__PURE__ */ new Date()).toISOString()) {
    const { observation, journeyId } = detail;
    const journeys = journeyId ? [await this.store.getJourney(journeyId)].filter((j) => j !== null) : await this.store.findJourneysByTrain(observation.trainNumber);
    const updated = [];
    for (const journey of journeys) {
      const check = shouldAcceptTelemetry(journey.telemetryHistory, observation);
      if (!check.accept) continue;
      if (observation.trainNumber === journey.leg1.trainNumber) {
        journey.leg1LatestTelemetry = observation;
      } else if (observation.trainNumber === journey.leg2.trainNumber) {
        journey.leg2LatestTelemetry = observation;
      }
      journey.telemetryHistory = [observation, ...journey.telemetryHistory].slice(0, 30);
      journey.updatedAt = nowIso;
      const evaluation = evaluateConnection(journey, nowIso);
      journey.alertState = evaluation.nextState;
      journey.latestEvaluation = evaluation;
      if (evaluation.shouldNotifySns) {
        await this.dispatchSnsAndRecord(journey, evaluation, nowIso);
      } else {
        this.recordDecision(journey, evaluation, nowIso);
      }
      await this.store.updateJourney(journey);
      updated.push(journey);
    }
    return updated;
  }
  async evaluateJourneyNow(journeyId, nowIso = (/* @__PURE__ */ new Date()).toISOString()) {
    const journey = await this.store.getJourney(journeyId);
    if (!journey) return null;
    const evaluation = evaluateConnection(journey, nowIso);
    journey.alertState = evaluation.nextState;
    journey.latestEvaluation = evaluation;
    journey.updatedAt = nowIso;
    if (evaluation.shouldNotifySns) {
      await this.dispatchSnsAndRecord(journey, evaluation, nowIso);
    } else {
      this.recordDecision(journey, evaluation, nowIso);
    }
    return this.store.updateJourney(journey);
  }
  async runWatchdogTick(nowIso = (/* @__PURE__ */ new Date()).toISOString()) {
    const active = await this.store.listActiveJourneys();
    let alertsSent = 0;
    const updatedJourneys = [];
    for (const journey of active) {
      const evaluation = evaluateConnection(journey, nowIso);
      journey.alertState = evaluation.nextState;
      journey.latestEvaluation = evaluation;
      journey.updatedAt = nowIso;
      if (evaluation.shouldNotifySns) {
        await this.dispatchSnsAndRecord(journey, evaluation, nowIso);
        alertsSent++;
      } else {
        this.recordDecision(journey, evaluation, nowIso);
      }
      await this.store.updateJourney(journey);
      updatedJourneys.push(journey);
    }
    return {
      evaluatedCount: active.length,
      alertsSent,
      journeys: updatedJourneys
    };
  }
  async simulateScenario(journeyId, scenario, nowIso = (/* @__PURE__ */ new Date()).toISOString()) {
    const journey = await this.store.getJourney(journeyId);
    if (!journey) return { journey: null, note: "Journey not found" };
    const seq = Date.now();
    switch (scenario) {
      case "reset_baseline": {
        const nowMs = new Date(nowIso).getTime();
        journey.leg1.scheduledTime = new Date(nowMs + 45 * 6e4).toISOString();
        journey.leg2.scheduledTime = new Date(nowMs + 85 * 6e4).toISOString();
        journey.leg1.expectedPlatform = 4;
        journey.leg2.expectedPlatform = 5;
        journey.alertState = "MONITORING";
        journey.lastAlertedAt = void 0;
        journey.leg2LatestTelemetry = void 0;
        const baselineObs = {
          trainNumber: journey.leg1.trainNumber,
          observedAt: nowIso,
          reportedDelayMinutes: 5,
          delayVelocityMinPerHour: 0,
          fogSeverity: "moderate",
          platform: 4,
          confidence: 0.92,
          source: "ntes_feed",
          sequenceId: seq,
          note: "Replay baseline: Train running +5m on same-island PF 4 -> PF 5"
        };
        journey.leg1LatestTelemetry = baselineObs;
        journey.telemetryHistory = [baselineObs];
        journey.decisionHistory = [];
        const evalRes = evaluateConnection(journey, nowIso);
        journey.alertState = evalRes.nextState;
        journey.latestEvaluation = evalRes;
        this.recordDecision(journey, evalRes, nowIso);
        await this.store.updateJourney(journey);
        return {
          journey,
          note: "Reset journey to clean MONITORING baseline (+5m, same-island PF 4 -> PF 5)."
        };
      }
      case "dense_fog_delay": {
        const obs = {
          trainNumber: journey.leg1.trainNumber,
          observedAt: nowIso,
          reportedDelayMinutes: 34,
          delayVelocityMinPerHour: 18,
          fogSeverity: "dense",
          platform: journey.leg1LatestTelemetry?.platform ?? journey.leg1.expectedPlatform ?? 4,
          confidence: 0.72,
          source: "ntes_feed",
          sequenceId: seq,
          note: "Scenario: Dense fog corridor delay spike (+34m)"
        };
        await this.ingestTelemetry(obs, journeyId, nowIso);
        return {
          journey: await this.store.getJourney(journeyId),
          note: "Injected dense fog delay (+34 min, +18m/hr velocity) via EventBridge -> Evaluator -> SNS."
        };
      }
      case "telemetry_blackout_35m": {
        const thirtyFiveMinAgo = new Date(new Date(nowIso).getTime() - 35 * 6e4).toISOString();
        const staleObs = {
          trainNumber: journey.leg1.trainNumber,
          observedAt: thirtyFiveMinAgo,
          reportedDelayMinutes: 14,
          delayVelocityMinPerHour: 14,
          fogSeverity: "severe",
          platform: journey.leg1LatestTelemetry?.platform ?? journey.leg1.expectedPlatform ?? 4,
          confidence: 0.55,
          source: "crowd_probe",
          sequenceId: seq,
          note: "Scenario: Last packet 35m ago before severe fog blackout"
        };
        journey.leg1LatestTelemetry = staleObs;
        journey.telemetryHistory = [staleObs, ...journey.telemetryHistory].slice(0, 30);
        await this.store.updateJourney(journey);
        const evaluated = await this.evaluateJourneyNow(journeyId, nowIso);
        return {
          journey: evaluated,
          note: "Simulated 35-min telemetry blackout in severe fog; Watchdog widened uncertainty cone and projected drift."
        };
      }
      case "platform_swap_far": {
        const currentLeg2 = journey.leg2LatestTelemetry?.platform ?? journey.leg2.expectedPlatform ?? 5;
        const farPlatform = currentLeg2 <= 3 ? 10 : 1;
        const obs = {
          trainNumber: journey.leg2.trainNumber,
          observedAt: nowIso,
          reportedDelayMinutes: journey.leg2LatestTelemetry?.reportedDelayMinutes ?? 0,
          fogSeverity: journey.leg1LatestTelemetry?.fogSeverity ?? "dense",
          platform: farPlatform,
          confidence: 0.92,
          source: "station_radar",
          sequenceId: seq,
          note: `Scenario: Leg 2 swapped to distant PF ${farPlatform} across Foot-Over-Bridge`
        };
        await this.ingestTelemetry(obs, journeyId, nowIso);
        return {
          journey: await this.store.getJourney(journeyId),
          note: `Swapped Leg 2 to distant PF ${farPlatform}; platform-change buffer recalculated.`
        };
      }
      case "leg2_also_delayed": {
        const obs = {
          trainNumber: journey.leg2.trainNumber,
          observedAt: nowIso,
          reportedDelayMinutes: 52,
          delayVelocityMinPerHour: 6,
          fogSeverity: "dense",
          platform: journey.leg2LatestTelemetry?.platform ?? journey.leg2.expectedPlatform ?? 5,
          confidence: 0.88,
          source: "ntes_feed",
          sequenceId: seq,
          note: "Scenario: Leg 2 delayed by 52 min due to incoming rake fog delay"
        };
        await this.ingestTelemetry(obs, journeyId, nowIso);
        return {
          journey: await this.store.getJourney(journeyId),
          note: "Leg 2 delayed +52 min; connection margin recovered!"
        };
      }
      case "out_of_order_packet": {
        const twoHoursAgo = new Date(new Date(nowIso).getTime() - 120 * 6e4).toISOString();
        const stalePacket = {
          trainNumber: journey.leg1.trainNumber,
          observedAt: twoHoursAgo,
          reportedDelayMinutes: 2,
          fogSeverity: "clear",
          platform: 4,
          confidence: 0.6,
          source: "crowd_probe",
          sequenceId: seq,
          note: "Delayed old packet from 2h ago"
        };
        const res = await this.ingestTelemetry(stalePacket, journeyId, nowIso);
        const latest = await this.store.getJourney(journeyId);
        return {
          journey: latest,
          note: res.rejected.length > 0 ? `Out-of-order packet rejected cleanly: ${res.rejected[0].reason}` : "Packet processed (no newer packet existed yet)."
        };
      }
    }
  }
  getMetadata() {
    return {
      stations: Object.values(STATIONS),
      trains: TRAIN_SERVICES
    };
  }
  recordDecision(journey, evaluation, nowIso, overrideAction) {
    const isSuppressed = !evaluation.shouldNotifySns && (evaluation.nextState === "AT_RISK" || evaluation.nextState === "WATCH") && evaluation.notificationReason.toLowerCase().includes("suppress");
    const entry = {
      id: `dec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: nowIso,
      state: evaluation.nextState,
      action: overrideAction ?? (isSuppressed ? "SUPPRESSED_COOLDOWN" : "EVALUATED"),
      missProbability: evaluation.missProbability,
      expectedSlackMinutes: evaluation.marginMinutes.expected,
      stalenessMinutes: evaluation.stalenessMinutes,
      reason: evaluation.notificationReason
    };
    journey.decisionHistory = [entry, ...journey.decisionHistory ?? []].slice(0, 20);
  }
  async dispatchSnsAndRecord(journey, evaluation, nowIso) {
    const dispatch = await this.notifier.sendConnectionAlert(journey, evaluation);
    journey.lastAlertedAt = nowIso;
    const entry = {
      id: `alt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: nowIso,
      previousState: evaluation.previousState,
      newState: evaluation.nextState,
      channel: dispatch.channel,
      reason: evaluation.notificationReason,
      missProbability: evaluation.missProbability,
      recommendedTrainNumber: evaluation.recommendedAlternatives[0]?.trainNumber,
      delivered: dispatch.delivered,
      formattedMessage: dispatch.formattedMessage
    };
    journey.alertHistory = [entry, ...journey.alertHistory].slice(0, 25);
    this.recordDecision(journey, evaluation, nowIso, "SNS_SENT");
  }
};

// src/store.ts
var import_client_dynamodb = require("@aws-sdk/client-dynamodb");
var import_lib_dynamodb = require("@aws-sdk/lib-dynamodb");
var TERMINAL_STATES = /* @__PURE__ */ new Set(["COMPLETED", "MISSED"]);
var DynamoDbJourneyStore = class {
  doc;
  tableName;
  constructor(tableName, client) {
    this.tableName = tableName;
    this.doc = import_lib_dynamodb.DynamoDBDocumentClient.from(client ?? new import_client_dynamodb.DynamoDBClient({}), {
      marshallOptions: { removeUndefinedValues: true }
    });
  }
  async createJourney(journey) {
    await this.doc.send(
      new import_lib_dynamodb.PutCommand({
        TableName: this.tableName,
        Item: {
          pk: `JOURNEY#${journey.journeyId}`,
          sk: "META",
          entityType: "JOURNEY",
          ...journey
        }
      })
    );
    return journey;
  }
  async getJourney(journeyId) {
    const res = await this.doc.send(
      new import_lib_dynamodb.GetCommand({
        TableName: this.tableName,
        Key: { pk: `JOURNEY#${journeyId}`, sk: "META" }
      })
    );
    if (!res.Item) return null;
    const { pk: _pk, sk: _sk, entityType: _et, ...journey } = res.Item;
    return journey;
  }
  async listJourneys() {
    const res = await this.doc.send(
      new import_lib_dynamodb.ScanCommand({
        TableName: this.tableName,
        FilterExpression: "entityType = :et",
        ExpressionAttributeValues: { ":et": "JOURNEY" }
      })
    );
    return (res.Items ?? []).map((item) => {
      const { pk: _pk, sk: _sk, entityType: _et, ...journey } = item;
      return journey;
    });
  }
  async listActiveJourneys() {
    const all = await this.listJourneys();
    return all.filter((j) => !TERMINAL_STATES.has(j.alertState));
  }
  async findJourneysByTrain(trainNumber) {
    const active = await this.listActiveJourneys();
    return active.filter(
      (j) => j.leg1.trainNumber === trainNumber || j.leg2.trainNumber === trainNumber
    );
  }
  async updateJourney(journey) {
    return this.createJourney(journey);
  }
  async deleteJourney(journeyId) {
    await this.doc.send(
      new import_lib_dynamodb.DeleteCommand({
        TableName: this.tableName,
        Key: { pk: `JOURNEY#${journeyId}`, sk: "META" }
      })
    );
  }
};
var InMemoryJourneyStore = class {
  items = /* @__PURE__ */ new Map();
  constructor(seed = []) {
    for (const j of seed) {
      this.items.set(j.journeyId, j);
    }
  }
  async createJourney(journey) {
    this.items.set(journey.journeyId, structuredClone(journey));
    return journey;
  }
  async getJourney(journeyId) {
    const item = this.items.get(journeyId);
    return item ? structuredClone(item) : null;
  }
  async listJourneys() {
    return Array.from(this.items.values()).map((j) => structuredClone(j)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
  async listActiveJourneys() {
    return (await this.listJourneys()).filter((j) => !TERMINAL_STATES.has(j.alertState));
  }
  async findJourneysByTrain(trainNumber) {
    return (await this.listActiveJourneys()).filter(
      (j) => j.leg1.trainNumber === trainNumber || j.leg2.trainNumber === trainNumber
    );
  }
  async updateJourney(journey) {
    this.items.set(journey.journeyId, structuredClone(journey));
    return journey;
  }
  async deleteJourney(journeyId) {
    this.items.delete(journeyId);
  }
};

// src/runtime.ts
function buildSeedJourneys() {
  const now = Date.now();
  const leg1Scheduled = new Date(now + 42 * 6e4).toISOString();
  const leg2Scheduled = new Date(now + 78 * 6e4).toISOString();
  const twentyMinAgo = new Date(now - 20 * 6e4).toISOString();
  const sample = {
    journeyId: "demo-cnb-winter",
    passengerName: "Parameshwar",
    transferStation: "CNB",
    mobilityProfile: "heavy_luggage",
    leg1: {
      trainNumber: "12004",
      trainName: "Lucknow Swarna Shatabdi",
      fromStation: "NDLS",
      toStation: "CNB",
      scheduledTime: leg1Scheduled,
      expectedPlatform: 4
    },
    leg2: {
      trainNumber: "14114",
      trainName: "Link / Sangam Express",
      fromStation: "CNB",
      toStation: "PRYJ",
      scheduledTime: leg2Scheduled,
      expectedPlatform: 9
    },
    alertState: "MONITORING",
    createdAt: new Date(now - 90 * 6e4).toISOString(),
    updatedAt: twentyMinAgo,
    leg1LatestTelemetry: {
      trainNumber: "12004",
      observedAt: twentyMinAgo,
      reportedDelayMinutes: 16,
      delayVelocityMinPerHour: 10,
      fogSeverity: "dense",
      platform: 4,
      confidence: 0.78,
      source: "ntes_feed",
      sequenceId: 1001,
      note: "Last NTES ping before entering dense fog stretch near Etawah"
    },
    telemetryHistory: [
      {
        trainNumber: "12004",
        observedAt: twentyMinAgo,
        reportedDelayMinutes: 16,
        delayVelocityMinPerHour: 10,
        fogSeverity: "dense",
        platform: 4,
        confidence: 0.78,
        source: "ntes_feed",
        sequenceId: 1001,
        note: "Last NTES ping before entering dense fog stretch near Etawah"
      }
    ],
    alertHistory: []
  };
  sample.latestEvaluation = evaluateConnection(sample, new Date(now).toISOString());
  sample.alertState = sample.latestEvaluation.nextState;
  return [sample];
}
var cachedLocalRuntime = null;
function getService() {
  const tableName = process.env.TABLE_NAME;
  const eventBusName = process.env.EVENT_BUS_NAME;
  const snsTopicArn = process.env.SNS_TOPIC_ARN;
  if (tableName && eventBusName && snsTopicArn) {
    const store = new DynamoDbJourneyStore(tableName);
    const bus = new AwsEventBridgePublisher(eventBusName);
    const notifier = new AwsSnsAlertNotifier(snsTopicArn);
    const service = new FogModeService(store, bus, notifier);
    return { store, bus, notifier, service, mode: "aws" };
  }
  if (!cachedLocalRuntime) {
    const store = new InMemoryJourneyStore(buildSeedJourneys());
    const notifier = new LocalSnsSimulatorNotifier();
    let serviceRef;
    const bus = new LocalEventBridgePublisher(async (detail) => {
      await serviceRef.processTelemetryEvent(detail);
    });
    serviceRef = new FogModeService(store, bus, notifier);
    cachedLocalRuntime = { store, bus, notifier, service: serviceRef };
  }
  return { ...cachedLocalRuntime, mode: "local" };
}

// src/handlers/api.ts
var WEB_DIR = import_node_path.default.join(__dirname, "web");
function tryServeStatic(cleanPath) {
  if (!import_node_fs.default.existsSync(WEB_DIR)) return null;
  let relPath = null;
  if (cleanPath === "/" || cleanPath === "/index.html") {
    relPath = "index.html";
  } else if (cleanPath.startsWith("/assets/")) {
    const safeName = import_node_path.default.basename(cleanPath);
    if (safeName && !safeName.includes("..")) {
      relPath = import_node_path.default.join("assets", safeName);
    }
  }
  if (!relPath) return null;
  const fullPath = import_node_path.default.join(WEB_DIR, relPath);
  if (!import_node_fs.default.existsSync(fullPath)) return null;
  const ext = import_node_path.default.extname(fullPath).toLowerCase();
  const contentType = ext === ".html" ? "text/html; charset=utf-8" : ext === ".js" ? "application/javascript; charset=utf-8" : ext === ".css" ? "text/css; charset=utf-8" : "application/octet-stream";
  return {
    statusCode: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=31536000, immutable"
    },
    body: import_node_fs.default.readFileSync(fullPath, "utf8")
  };
}
var CORS_HEADERS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type,Authorization",
  "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS"
};
function json(statusCode, body) {
  return {
    statusCode,
    headers: CORS_HEADERS,
    body: JSON.stringify(body)
  };
}
async function routeRequest(method, path2, rawBody) {
  if (method === "OPTIONS") {
    return { statusCode: 204, headers: CORS_HEADERS, body: "" };
  }
  const { service, store, mode } = getService();
  const cleanPath = path2.replace(/\/+$/, "") || "/";
  try {
    if (method === "GET") {
      const staticRes = tryServeStatic(cleanPath);
      if (staticRes) return staticRes;
    }
    if (method === "GET" && cleanPath === "/health") {
      return json(200, {
        ok: true,
        service: "fogmod-api",
        mode,
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
    if (method === "GET" && cleanPath === "/metadata") {
      return json(200, service.getMetadata());
    }
    if (method === "GET" && cleanPath === "/journeys") {
      const journeys = await store.listJourneys();
      return json(200, { journeys, mode });
    }
    if (method === "POST" && cleanPath === "/journeys") {
      const body = JSON.parse(rawBody || "{}");
      if (!body.transferStation || !body.leg1?.trainNumber || !body.leg2?.trainNumber) {
        return json(400, { error: "transferStation, leg1, and leg2 are required." });
      }
      const journey = await service.createJourney(body);
      return json(201, { journey });
    }
    if (method === "POST" && cleanPath === "/watchdog/tick") {
      const result = await service.runWatchdogTick();
      return json(200, result);
    }
    if (method === "POST" && cleanPath === "/telemetry") {
      const body = JSON.parse(rawBody || "{}");
      const observation = body.observation ?? body;
      if (!observation?.trainNumber) {
        return json(400, { error: "observation.trainNumber is required." });
      }
      const res = await service.ingestTelemetry(observation, body.journeyId);
      return json(202, res);
    }
    const journeyMatch = cleanPath.match(/^\/journeys\/([^/]+)$/);
    if (journeyMatch) {
      const journeyId = decodeURIComponent(journeyMatch[1]);
      if (method === "GET") {
        const journey = await store.getJourney(journeyId);
        if (!journey) return json(404, { error: "Journey not found" });
        return json(200, { journey });
      }
      if (method === "DELETE") {
        await store.deleteJourney(journeyId);
        return json(200, { deleted: true, journeyId });
      }
    }
    const evalMatch = cleanPath.match(/^\/journeys\/([^/]+)\/evaluate$/);
    if (method === "POST" && evalMatch) {
      const journeyId = decodeURIComponent(evalMatch[1]);
      const journey = await service.evaluateJourneyNow(journeyId);
      if (!journey) return json(404, { error: "Journey not found" });
      return json(200, { journey });
    }
    const telMatch = cleanPath.match(/^\/journeys\/([^/]+)\/telemetry$/);
    if (method === "POST" && telMatch) {
      const journeyId = decodeURIComponent(telMatch[1]);
      const observation = JSON.parse(rawBody || "{}");
      if (!observation?.trainNumber) {
        return json(400, { error: "trainNumber is required." });
      }
      const res = await service.ingestTelemetry(observation, journeyId);
      const journey = await store.getJourney(journeyId);
      return json(200, { ...res, journey });
    }
    const simMatch = cleanPath.match(/^\/journeys\/([^/]+)\/simulate$/);
    if (method === "POST" && simMatch) {
      const journeyId = decodeURIComponent(simMatch[1]);
      const body = JSON.parse(rawBody || "{}");
      if (!body.scenario) {
        return json(400, { error: "scenario is required." });
      }
      const res = await service.simulateScenario(journeyId, body.scenario);
      if (!res.journey) return json(404, { error: "Journey not found" });
      return json(200, res);
    }
    return json(404, { error: `Route not found: ${method} ${cleanPath}` });
  } catch (err) {
    console.error("API Error:", err);
    return json(500, {
      error: err instanceof Error ? err.message : "Internal server error"
    });
  }
}
async function handler(event) {
  const method = event.requestContext.http.method.toUpperCase();
  const path2 = event.rawPath || "/";
  return routeRequest(method, path2, event.body);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  handler,
  routeRequest
});
//# sourceMappingURL=index.js.map
