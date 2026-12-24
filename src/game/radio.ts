// Pure lofi radio station catalog & helper logic — zero DOM or audio imports.

export interface RadioStation {
  id: 'hearthside' | 'pineridge' | 'depottape';
  freq: string;
  name: string;
  mood: string;
  accent: string;
  bpm: number;
  swing: number;
  crackle: number;
  leadStyle: 'rhodes' | 'bell' | 'pluck';
  chords: ReadonlyArray<ReadonlyArray<number>>; // MIDI note numbers per bar
  bass: ReadonlyArray<number>; // MIDI root per bar
  melodyPool: ReadonlyArray<number>; // MIDI scale notes
  tracks: ReadonlyArray<string>;
}

export const RADIO_STATIONS: ReadonlyArray<RadioStation> = [
  {
    id: 'hearthside',
    freq: '94.7',
    name: 'Hearthside Lofi',
    mood: 'Warm Vinyl',
    accent: '#f5b027',
    bpm: 72,
    swing: 0.08,
    crackle: 0.022,
    leadStyle: 'rhodes',
    // Fmaj7 -> Dm7 -> Bbmaj7 -> C9
    chords: [
      [53, 57, 60, 64, 67],
      [50, 53, 57, 60, 64],
      [46, 50, 53, 57, 62],
      [48, 52, 55, 58, 62],
    ],
    bass: [41, 38, 34, 36],
    melodyPool: [65, 67, 69, 72, 74, 76, 79],
    tracks: [
      'Snow on Cedar Eaves',
      'Kettle & Windowpane',
      'Midnight Salt Run',
      'Amber Porchlight',
    ],
  },
  {
    id: 'pineridge',
    freq: '101.3',
    name: 'Pine Ridge Chill',
    mood: 'Alpine Ambient',
    accent: '#38bdf8',
    bpm: 64,
    swing: 0.04,
    crackle: 0.012,
    leadStyle: 'bell',
    // Cmaj9 -> Am9 -> Fmaj7 -> G6
    chords: [
      [48, 55, 59, 62, 64],
      [45, 52, 55, 59, 60],
      [41, 48, 52, 57, 60],
      [43, 50, 55, 59, 64],
    ],
    bass: [36, 33, 29, 31],
    melodyPool: [67, 69, 71, 72, 74, 76, 79, 81],
    tracks: [
      'Chairlift Daydream',
      'Frosty Morning Drift',
      'Bluebird Horizon',
      'Frozen Lake Echoes',
    ],
  },
  {
    id: 'depottape',
    freq: '88.5',
    name: 'Depot Tape Beats',
    mood: 'Dusty Boom-Bap',
    accent: '#fb7185',
    bpm: 84,
    swing: 0.14,
    crackle: 0.028,
    leadStyle: 'pluck',
    // Gm7 -> C7 -> Fmaj7 -> D7alt
    chords: [
      [55, 58, 62, 65],
      [48, 52, 58, 62],
      [53, 57, 60, 64],
      [50, 54, 60, 63],
    ],
    bass: [43, 36, 41, 38],
    melodyPool: [62, 65, 67, 69, 70, 72, 74, 77],
    tracks: [
      'Diesel Warmup',
      'Shovel Shuffle',
      'Blizzard Boombox',
      'Corner Store Cocoa',
    ],
  },
];

export const TRACK_DURATION_SEC = 44;

export function getRadioStation(index: number): RadioStation {
  const len = RADIO_STATIONS.length;
  const safe = ((Math.floor(index) % len) + len) % len;
  return RADIO_STATIONS[safe];
}

export function cycleRadioStation(index: number, delta: number): number {
  const len = RADIO_STATIONS.length;
  return ((Math.floor(index) + delta) % len + len) % len;
}

export function getNextTrackIndex(stationIndex: number, currentTrackIndex: number): number {
  const station = getRadioStation(stationIndex);
  return (Math.floor(currentTrackIndex) + 1) % station.tracks.length;
}

export function getRadioTrackTitle(stationIndex: number, trackIndex: number): string {
  const station = getRadioStation(stationIndex);
  const len = station.tracks.length;
  const safe = ((Math.floor(trackIndex) % len) + len) % len;
  return station.tracks[safe];
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function clampRadioVolume(v: number): number {
  if (!Number.isFinite(v)) return 0.55;
  return Math.max(0, Math.min(1, v));
}
