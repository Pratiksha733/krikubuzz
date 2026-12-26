import { Match } from '../models/Match.js';

export async function ensureDemoMatch() {
  const existing = await Match.findOne({ matchId: 'demo-t20-01' });
  if (!existing) {
    await Match.create({
      matchId: 'demo-t20-01',
      teamA: 'India',
      teamB: 'Australia',
      format: 'T20 International',
      status: 'in_progress',
      currentInnings: 2,
      currentRuns: 142,
      currentWickets: 3,
      legalBalls: 94,
      currentOver: 16,
    });
    console.log('Seeded demo-t20-01 match record in MongoDB');
  }
}
