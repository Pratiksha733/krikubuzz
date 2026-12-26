/**
 * Temporary frontend demonstration fixtures for Phase 1.
 * Clearly separated from real backend/WebSocket data.
 * Phase 2 will replace these with live API & WebSocket responses.
 */

export const DEMO_MATCH = {
  id: 'demo-t20-01',
  isDemoFixture: true,
  format: 'T20 International',
  series: 'Champions T20 Series • Match 4',
  venue: 'M. Chinnaswamy Stadium, Bengaluru',
  status: 'in_progress', // 'not_started' | 'in_progress' | 'completed'
  statusText: 'Demo Fixture • 2nd Innings in Progress',
  currentInnings: 2,
  target: 185,
  battingTeam: {
    name: 'India',
    shortName: 'IND',
    color: '#3B82F6',
    runs: 142,
    wickets: 3,
    overs: '15.4',
    runRate: '9.06',
    requiredRunRate: '9.92',
  },
  bowlingTeam: {
    name: 'Australia',
    shortName: 'AUS',
    color: '#F59E0B',
    runs: 184,
    wickets: 6,
    overs: '20.0',
    runRate: '9.20',
  },
  currentOver: {
    overNumber: 16,
    bowler: 'Mitchell Starc',
    balls: ['1', '4', '0', '6'],
  },
  batters: [
    { name: 'Suryakumar Yadav', runs: 54, balls: 29, fours: 6, sixes: 3, strikeRate: '186.2', onStrike: true },
    { name: 'Hardik Pandya', runs: 22, balls: 14, fours: 2, sixes: 1, strikeRate: '157.1', onStrike: false },
  ],
};

export const DEMO_COMMENTARY = [
  {
    id: 'c-10',
    over: '15.4',
    runs: 6,
    extras: null,
    isWicket: false,
    type: 'six',
    description: 'Starc to Suryakumar Yadav, SIX! Whipped effortlessly over deep square leg.',
    aiNote: 'AI Companion: Back-to-back pressure release—India’s required rate drops below 10.',
  },
  {
    id: 'c-9',
    over: '15.3',
    runs: 0,
    extras: null,
    isWicket: false,
    type: 'dot',
    description: 'Starc to Suryakumar Yadav, no run. Sharp yorker outside off, dug out to cover.',
    aiNote: null,
  },
  {
    id: 'c-8',
    over: '15.2',
    runs: 4,
    extras: null,
    isWicket: false,
    type: 'boundary',
    description: 'Starc to Suryakumar Yadav, FOUR! Slashed hard past backward point.',
    aiNote: null,
  },
  {
    id: 'c-7',
    over: '15.1',
    runs: 1,
    extras: null,
    isWicket: false,
    type: 'runs',
    description: 'Starc to Hardik Pandya, 1 run. Guided down to third man.',
    aiNote: null,
  },
  {
    id: 'c-6',
    over: '14.6',
    runs: 1,
    extras: '1w',
    isWicket: false,
    type: 'extra',
    description: 'Zampa to Hardik Pandya, 1 wide. Sliding down the leg side.',
    aiNote: null,
  },
  {
    id: 'c-5',
    over: '14.5',
    runs: 0,
    extras: null,
    isWicket: true,
    type: 'wicket',
    description: 'Zampa to Tilak Varma, OUT! Caught at long-on trying to clear the rope.',
    aiNote: 'AI Companion: Key breakthrough for Australia right before the death overs.',
  },
  {
    id: 'c-4',
    over: '14.4',
    runs: 2,
    extras: null,
    isWicket: false,
    type: 'runs',
    description: 'Zampa to Tilak Varma, 2 runs. Tucked into the gap at mid-wicket.',
    aiNote: null,
  },
];

export const DEMO_OVER_PROGRESSION = [
  { over: 11, runs: 8, wickets: 0 },
  { over: 12, runs: 11, wickets: 1 },
  { over: 13, runs: 6, wickets: 0 },
  { over: 14, runs: 14, wickets: 0 },
  { over: 15, runs: 7, wickets: 1 },
  { over: 16, runs: 11, wickets: 0 },
];

export const DEMO_LEADERBOARD = [
  { rank: 1, userId: 'u-1', name: 'Aarav Sharma', points: 420, correctPredictions: 9 },
  { rank: 2, userId: 'u-2', name: 'Priya Nair', points: 390, correctPredictions: 8 },
  { rank: 3, userId: 'u-3', name: 'Rohan Verma', points: 355, correctPredictions: 7 },
  { rank: 4, userId: 'u-4', name: 'Meera Iyer', points: 310, correctPredictions: 6 },
  { rank: 5, userId: 'u-5', name: 'Kabir Patel', points: 280, correctPredictions: 6 },
];

export const DEMO_CHAT_MESSAGES = [
  {
    id: 'm-1',
    sender: 'Aarav',
    text: 'Suryakumar is timing everything tonight!',
    timestamp: '19:42',
    isCurrentUser: false,
  },
  {
    id: 'm-2',
    sender: 'Priya',
    text: 'Over 16 is going to be crucial for the chase.',
    timestamp: '19:43',
    isCurrentUser: false,
  },
];
