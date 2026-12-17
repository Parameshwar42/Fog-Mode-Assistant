import { StationProfile, TrainService } from './types.js';

export const STATIONS: Record<string, StationProfile> = {
  NDLS: {
    code: 'NDLS',
    name: 'New Delhi',
    city: 'Delhi',
    platforms: 16,
    islandPairs: [
      [2, 3],
      [4, 5],
      [6, 7],
      [8, 9],
      [10, 11],
      [12, 13],
      [14, 15],
    ],
    fobClimbMinutes: 5.5,
    perPlatformGapMinutes: 0.9,
    fogCongestionFactor: 1.35,
    hasEscalators: true,
  },
  ANVT: {
    code: 'ANVT',
    name: 'Anand Vihar Terminal',
    city: 'Delhi',
    platforms: 7,
    islandPairs: [
      [2, 3],
      [4, 5],
      [6, 7],
    ],
    fobClimbMinutes: 4.5,
    perPlatformGapMinutes: 0.85,
    fogCongestionFactor: 1.25,
    hasEscalators: true,
  },
  GZB: {
    code: 'GZB',
    name: 'Ghaziabad Junction',
    city: 'Ghaziabad',
    platforms: 6,
    islandPairs: [
      [1, 2],
      [3, 4],
      [5, 6],
    ],
    fobClimbMinutes: 3.5,
    perPlatformGapMinutes: 0.75,
    fogCongestionFactor: 1.2,
    hasEscalators: false,
  },
  CNB: {
    code: 'CNB',
    name: 'Kanpur Central',
    city: 'Kanpur',
    platforms: 10,
    islandPairs: [
      [2, 3],
      [4, 5],
      [6, 7],
      [8, 9],
    ],
    fobClimbMinutes: 5.0,
    perPlatformGapMinutes: 0.95,
    fogCongestionFactor: 1.35,
    hasEscalators: true,
  },
  PRYJ: {
    code: 'PRYJ',
    name: 'Prayagraj Junction',
    city: 'Prayagraj',
    platforms: 10,
    islandPairs: [
      [2, 3],
      [4, 5],
      [7, 8],
    ],
    fobClimbMinutes: 4.8,
    perPlatformGapMinutes: 0.9,
    fogCongestionFactor: 1.3,
    hasEscalators: true,
  },
  LKO: {
    code: 'LKO',
    name: 'Lucknow Charbagh',
    city: 'Lucknow',
    platforms: 9,
    islandPairs: [
      [2, 3],
      [4, 5],
      [6, 7],
    ],
    fobClimbMinutes: 4.5,
    perPlatformGapMinutes: 0.85,
    fogCongestionFactor: 1.28,
    hasEscalators: true,
  },
  AGC: {
    code: 'AGC',
    name: 'Agra Cantt',
    city: 'Agra',
    platforms: 6,
    islandPairs: [
      [2, 3],
      [4, 5],
    ],
    fobClimbMinutes: 3.8,
    perPlatformGapMinutes: 0.8,
    fogCongestionFactor: 1.22,
    hasEscalators: true,
  },
  UMB: {
    code: 'UMB',
    name: 'Ambala Cantt',
    city: 'Ambala',
    platforms: 7,
    islandPairs: [
      [2, 3],
      [4, 5],
      [6, 7],
    ],
    fobClimbMinutes: 4.0,
    perPlatformGapMinutes: 0.8,
    fogCongestionFactor: 1.3,
    hasEscalators: false,
  },
  BSB: {
    code: 'BSB',
    name: 'Varanasi Junction',
    city: 'Varanasi',
    platforms: 9,
    islandPairs: [
      [2, 3],
      [4, 5],
      [6, 7],
    ],
    fobClimbMinutes: 4.6,
    perPlatformGapMinutes: 0.85,
    fogCongestionFactor: 1.3,
    hasEscalators: true,
  },
  DDU: {
    code: 'DDU',
    name: 'Pt. DD Upadhyaya Jn',
    city: 'Mughalsarai',
    platforms: 8,
    islandPairs: [
      [1, 2],
      [3, 4],
      [5, 6],
      [7, 8],
    ],
    fobClimbMinutes: 4.2,
    perPlatformGapMinutes: 0.85,
    fogCongestionFactor: 1.32,
    hasEscalators: false,
  },
};

export const STATION_LIST: StationProfile[] = Object.values(STATIONS);

/**
 * Sample winter corridor timetable (minute offsets from 00:00 IST of trip day).
 * Includes morning/midday feeder trains and multiple onward connections so
 * alternative recommendations are always grounded in realistic corridor services.
 */
export const TRAIN_SERVICES: TrainService[] = [
  // --- Feeder trains into CNB (Kanpur Central) & NDLS ---
  {
    trainNumber: '12004',
    trainName: 'Lucknow Swarna Shatabdi',
    category: 'Shatabdi',
    stops: [
      { stationCode: 'NDLS', arrivalOffsetMinutes: null, departureOffsetMinutes: 370, defaultPlatform: 1 },
      { stationCode: 'GZB', arrivalOffsetMinutes: 400, departureOffsetMinutes: 402, defaultPlatform: 2 },
      { stationCode: 'CNB', arrivalOffsetMinutes: 675, departureOffsetMinutes: 680, defaultPlatform: 4 },
      { stationCode: 'LKO', arrivalOffsetMinutes: 765, departureOffsetMinutes: null, defaultPlatform: 1 },
    ],
  },
  {
    trainNumber: '22436',
    trainName: 'NDLS–BSB Vande Bharat',
    category: 'Vande Bharat',
    stops: [
      { stationCode: 'NDLS', arrivalOffsetMinutes: null, departureOffsetMinutes: 360, defaultPlatform: 16 },
      { stationCode: 'CNB', arrivalOffsetMinutes: 612, departureOffsetMinutes: 617, defaultPlatform: 1 },
      { stationCode: 'PRYJ', arrivalOffsetMinutes: 728, departureOffsetMinutes: 730, defaultPlatform: 6 },
      { stationCode: 'BSB', arrivalOffsetMinutes: 840, departureOffsetMinutes: null, defaultPlatform: 1 },
    ],
  },
  {
    trainNumber: '12418',
    trainName: 'Prayagraj Express',
    category: 'Superfast',
    stops: [
      { stationCode: 'PRYJ', arrivalOffsetMinutes: null, departureOffsetMinutes: 1330, defaultPlatform: 1 },
      { stationCode: 'CNB', arrivalOffsetMinutes: 1465, departureOffsetMinutes: 1470, defaultPlatform: 3 },
      { stationCode: 'GZB', arrivalOffsetMinutes: 1805, departureOffsetMinutes: 1807, defaultPlatform: 4 },
      { stationCode: 'NDLS', arrivalOffsetMinutes: 1845, departureOffsetMinutes: null, defaultPlatform: 12 },
    ],
  },
  {
    trainNumber: '12002',
    trainName: 'Rani Kamalapati Shatabdi',
    category: 'Shatabdi',
    stops: [
      { stationCode: 'NDLS', arrivalOffsetMinutes: null, departureOffsetMinutes: 360, defaultPlatform: 2 },
      { stationCode: 'AGC', arrivalOffsetMinutes: 475, departureOffsetMinutes: 480, defaultPlatform: 1 },
    ],
  },
  {
    trainNumber: '12420',
    trainName: 'Gomti Express',
    category: 'Superfast',
    stops: [
      { stationCode: 'NDLS', arrivalOffsetMinutes: null, departureOffsetMinutes: 745, defaultPlatform: 9 },
      { stationCode: 'GZB', arrivalOffsetMinutes: 785, departureOffsetMinutes: 787, defaultPlatform: 3 },
      { stationCode: 'CNB', arrivalOffsetMinutes: 1120, departureOffsetMinutes: 1125, defaultPlatform: 8 },
      { stationCode: 'LKO', arrivalOffsetMinutes: 1230, departureOffsetMinutes: null, defaultPlatform: 5 },
    ],
  },
  // --- Onward services from CNB -> PRYJ / BSB / LKO ---
  {
    trainNumber: '12452',
    trainName: 'Shram Shakti Express',
    category: 'Superfast',
    stops: [
      { stationCode: 'NDLS', arrivalOffsetMinutes: null, departureOffsetMinutes: 1435, defaultPlatform: 7 },
      { stationCode: 'CNB', arrivalOffsetMinutes: 1785, departureOffsetMinutes: null, defaultPlatform: 2 },
    ],
  },
  {
    trainNumber: '12302',
    trainName: 'Howrah Rajdhani Express',
    category: 'Rajdhani',
    stops: [
      { stationCode: 'NDLS', arrivalOffsetMinutes: null, departureOffsetMinutes: 1010, defaultPlatform: 3 },
      { stationCode: 'CNB', arrivalOffsetMinutes: 1295, departureOffsetMinutes: 1300, defaultPlatform: 2 },
      { stationCode: 'PRYJ', arrivalOffsetMinutes: 1425, departureOffsetMinutes: 1427, defaultPlatform: 4 },
      { stationCode: 'DDU', arrivalOffsetMinutes: 1550, departureOffsetMinutes: 1560, defaultPlatform: 2 },
    ],
  },
  {
    trainNumber: '14114',
    trainName: 'Link / Sangam Express',
    category: 'Express',
    stops: [
      { stationCode: 'CNB', arrivalOffsetMinutes: 705, departureOffsetMinutes: 715, defaultPlatform: 9 },
      { stationCode: 'PRYJ', arrivalOffsetMinutes: 865, departureOffsetMinutes: null, defaultPlatform: 5 },
    ],
  },
  {
    trainNumber: '22416',
    trainName: 'Vande Bharat Afternoon',
    category: 'Vande Bharat',
    stops: [
      { stationCode: 'NDLS', arrivalOffsetMinutes: null, departureOffsetMinutes: 900, defaultPlatform: 15 },
      { stationCode: 'CNB', arrivalOffsetMinutes: 1145, departureOffsetMinutes: 1150, defaultPlatform: 1 },
      { stationCode: 'PRYJ', arrivalOffsetMinutes: 1265, departureOffsetMinutes: 1267, defaultPlatform: 3 },
      { stationCode: 'BSB', arrivalOffsetMinutes: 1380, departureOffsetMinutes: null, defaultPlatform: 2 },
    ],
  },
  {
    trainNumber: '14164',
    trainName: 'Sangam Express',
    category: 'Express',
    stops: [
      { stationCode: 'CNB', arrivalOffsetMinutes: 765, departureOffsetMinutes: 775, defaultPlatform: 6 },
      { stationCode: 'PRYJ', arrivalOffsetMinutes: 930, departureOffsetMinutes: null, defaultPlatform: 8 },
    ],
  },
  {
    trainNumber: '12560',
    trainName: 'Shiv Ganga Express',
    category: 'Superfast',
    stops: [
      { stationCode: 'NDLS', arrivalOffsetMinutes: null, departureOffsetMinutes: 1205, defaultPlatform: 11 },
      { stationCode: 'CNB', arrivalOffsetMinutes: 1500, departureOffsetMinutes: 1505, defaultPlatform: 5 },
      { stationCode: 'PRYJ', arrivalOffsetMinutes: 1625, departureOffsetMinutes: 1630, defaultPlatform: 2 },
      { stationCode: 'BSB', arrivalOffsetMinutes: 1760, departureOffsetMinutes: null, defaultPlatform: 4 },
    ],
  },
  {
    trainNumber: '12180',
    trainName: 'Agra–Lucknow Intercity',
    category: 'Superfast',
    stops: [
      { stationCode: 'AGC', arrivalOffsetMinutes: null, departureOffsetMinutes: 390, defaultPlatform: 2 },
      { stationCode: 'CNB', arrivalOffsetMinutes: 645, departureOffsetMinutes: 650, defaultPlatform: 7 },
      { stationCode: 'LKO', arrivalOffsetMinutes: 745, departureOffsetMinutes: null, defaultPlatform: 3 },
    ],
  },
  {
    trainNumber: '64206',
    trainName: 'CNB–LKO Winter MEMU',
    category: 'MEMU',
    stops: [
      { stationCode: 'CNB', arrivalOffsetMinutes: null, departureOffsetMinutes: 720, defaultPlatform: 10 },
      { stationCode: 'LKO', arrivalOffsetMinutes: 825, departureOffsetMinutes: null, defaultPlatform: 8 },
    ],
  },
  {
    trainNumber: '12104',
    trainName: 'Lucknow–Pune SF Special',
    category: 'Superfast',
    stops: [
      { stationCode: 'LKO', arrivalOffsetMinutes: null, departureOffsetMinutes: 810, defaultPlatform: 2 },
      { stationCode: 'CNB', arrivalOffsetMinutes: 895, departureOffsetMinutes: 905, defaultPlatform: 4 },
    ],
  },
  {
    trainNumber: '12554',
    trainName: 'Vaishali Superfast',
    category: 'Superfast',
    stops: [
      { stationCode: 'NDLS', arrivalOffsetMinutes: null, departureOffsetMinutes: 1240, defaultPlatform: 13 },
      { stationCode: 'GZB', arrivalOffsetMinutes: 1278, departureOffsetMinutes: 1280, defaultPlatform: 1 },
      { stationCode: 'CNB', arrivalOffsetMinutes: 1595, departureOffsetMinutes: 1600, defaultPlatform: 3 },
      { stationCode: 'LKO', arrivalOffsetMinutes: 1700, departureOffsetMinutes: null, defaultPlatform: 6 },
    ],
  },
  {
    trainNumber: '15004',
    trainName: 'Chauri Chaura Express',
    category: 'Express',
    stops: [
      { stationCode: 'CNB', arrivalOffsetMinutes: null, departureOffsetMinutes: 850, defaultPlatform: 8 },
      { stationCode: 'PRYJ', arrivalOffsetMinutes: 1015, departureOffsetMinutes: 1025, defaultPlatform: 7 },
      { stationCode: 'BSB', arrivalOffsetMinutes: 1170, departureOffsetMinutes: null, defaultPlatform: 5 },
    ],
  },
  {
    trainNumber: '20802',
    trainName: 'Magadh Express',
    category: 'Superfast',
    stops: [
      { stationCode: 'NDLS', arrivalOffsetMinutes: null, departureOffsetMinutes: 1265, defaultPlatform: 10 },
      { stationCode: 'CNB', arrivalOffsetMinutes: 1585, departureOffsetMinutes: 1590, defaultPlatform: 7 },
      { stationCode: 'PRYJ', arrivalOffsetMinutes: 1715, departureOffsetMinutes: 1720, defaultPlatform: 4 },
      { stationCode: 'DDU', arrivalOffsetMinutes: 1845, departureOffsetMinutes: null, defaultPlatform: 3 },
    ],
  },
  // --- NDLS / UMB / AGC corridor services ---
  {
    trainNumber: '12011',
    trainName: 'Kalka Shatabdi Express',
    category: 'Shatabdi',
    stops: [
      { stationCode: 'NDLS', arrivalOffsetMinutes: null, departureOffsetMinutes: 460, defaultPlatform: 1 },
      { stationCode: 'UMB', arrivalOffsetMinutes: 615, departureOffsetMinutes: null, defaultPlatform: 2 },
    ],
  },
  {
    trainNumber: '12045',
    trainName: 'Chandigarh Shatabdi',
    category: 'Shatabdi',
    stops: [
      { stationCode: 'NDLS', arrivalOffsetMinutes: null, departureOffsetMinutes: 1155, defaultPlatform: 3 },
      { stationCode: 'UMB', arrivalOffsetMinutes: 1310, departureOffsetMinutes: null, defaultPlatform: 4 },
    ],
  },
  {
    trainNumber: '12925',
    trainName: 'Paschim Express',
    category: 'Superfast',
    stops: [
      { stationCode: 'NDLS', arrivalOffsetMinutes: 640, departureOffsetMinutes: 665, defaultPlatform: 14 },
      { stationCode: 'UMB', arrivalOffsetMinutes: 865, departureOffsetMinutes: null, defaultPlatform: 6 },
    ],
  },
  {
    trainNumber: '12057',
    trainName: 'Jan Shatabdi Express',
    category: 'Shatabdi',
    stops: [
      { stationCode: 'NDLS', arrivalOffsetMinutes: null, departureOffsetMinutes: 875, defaultPlatform: 5 },
      { stationCode: 'UMB', arrivalOffsetMinutes: 1050, departureOffsetMinutes: null, defaultPlatform: 1 },
    ],
  },
  {
    trainNumber: '22447',
    trainName: 'Amb Andaura Vande Bharat',
    category: 'Vande Bharat',
    stops: [
      { stationCode: 'NDLS', arrivalOffsetMinutes: null, departureOffsetMinutes: 350, defaultPlatform: 16 },
      { stationCode: 'UMB', arrivalOffsetMinutes: 485, departureOffsetMinutes: null, defaultPlatform: 3 },
    ],
  },
  {
    trainNumber: '12497',
    trainName: 'Shane Punjab Express',
    category: 'Superfast',
    stops: [
      { stationCode: 'NDLS', arrivalOffsetMinutes: null, departureOffsetMinutes: 400, defaultPlatform: 8 },
      { stationCode: 'UMB', arrivalOffsetMinutes: 585, departureOffsetMinutes: null, defaultPlatform: 5 },
    ],
  },
  {
    trainNumber: '14217',
    trainName: 'Unchahar Express',
    category: 'Express',
    stops: [
      { stationCode: 'PRYJ', arrivalOffsetMinutes: null, departureOffsetMinutes: 840, defaultPlatform: 9 },
      { stationCode: 'CNB', arrivalOffsetMinutes: 1005, departureOffsetMinutes: 1015, defaultPlatform: 6 },
      { stationCode: 'GZB', arrivalOffsetMinutes: 1380, departureOffsetMinutes: 1382, defaultPlatform: 2 },
      { stationCode: 'NDLS', arrivalOffsetMinutes: 1425, departureOffsetMinutes: null, defaultPlatform: 11 },
      { stationCode: 'UMB', arrivalOffsetMinutes: 1630, departureOffsetMinutes: null, defaultPlatform: 4 },
    ],
  },
];

export function formatOffsetTime(baseDayIso: string, offsetMinutes: number): string {
  const dayStart = new Date(baseDayIso);
  dayStart.setUTCHours(0, 0, 0, 0);
  // Shift to IST midnight baseline (UTC+05:30 = 330 min) so local offsets align intuitively
  const ms = dayStart.getTime() + (offsetMinutes - 330) * 60_000;
  return new Date(ms).toISOString();
}
