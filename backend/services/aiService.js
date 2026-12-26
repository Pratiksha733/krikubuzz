import mongoose from 'mongoose';
import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { generateGeminiText } from './geminiService.js';
import { getOpenCricketMatchById } from './openCricketService.js';

async function resolveMatchContext(idOrMatchId) {
  let match = null;
  if (mongoose.Types.ObjectId.isValid(idOrMatchId)) {
    match = await Match.findById(idOrMatchId).lean();
  }
  if (!match) {
    match = await Match.findOne({ matchId: idOrMatchId }).lean();
  }

  if (match) {
    const recentBalls = await Ball.find({ matchId: match._id }).sort({ seq: -1 }).limit(18).lean();
    const previousOverNumber = Math.max(1, (match.currentOver || 1) - 1);
    const prevOverBalls = recentBalls.filter(
      (b) => b.innings === match.currentInnings && b.over === previousOverNumber
    );
    const prevOverRuns = prevOverBalls.reduce((sum, b) => sum + (b.totalRuns || 0), 0);
    const oversCompleted = Math.floor((match.legalBalls || 0) / 6);
    const ballsInCurrentOver = (match.legalBalls || 0) % 6;

    return {
      source: match.dataSource || 'mongodb',
      matchId: match.matchId,
      teams: `${match.teamA} vs ${match.teamB}`,
      format: match.format,
      status: match.status,
      currentInnings: match.currentInnings,
      score: `${match.currentRuns}/${match.currentWickets}`,
      overs: `${oversCompleted}.${ballsInCurrentOver}`,
      previousOver: {
        overNumber: previousOverNumber,
        runsScored: prevOverBalls.length > 0 ? prevOverRuns : null,
        deliveriesRecorded: prevOverBalls.length,
      },
      recentDeliveries: recentBalls.slice(0, 6).map((b) => ({
        over: `${b.over}.${b.ball}`,
        totalRuns: b.totalRuns,
        wicket: b.wicket,
        deliveryType: b.deliveryType,
      })),
    };
  }

  // Fallback to OpenCricket API for real external matches
  try {
    const ocRes = await getOpenCricketMatchById(idOrMatchId);
    const m = ocRes?.data || ocRes;
    if (m?.id) {
      return {
        source: 'opencricket',
        matchId: m.id,
        teams: (m.teams || []).map((t) => t.name).join(' vs '),
        format: m.format,
        competition: m.competition?.name,
        venue: m.venue?.name,
        result: m.result,
        innings: (m.innings || []).map((inn) => ({
          number: inn.number,
          team: inn.team,
          total: inn.total,
          target: inn.target,
        })),
      };
    }
  } catch {
    // Ignore if not found in OpenCricket
  }

  return null;
}

export async function generateMatchAnswer(matchIdOrSlug, question) {
  const context = await resolveMatchContext(matchIdOrSlug);
  if (!context) {
    const err = new Error('Match not found.');
    err.statusCode = 404;
    throw err;
  }

  const systemInstruction =
    'You are the Krikbuzz Live AI Match Companion. Answer the user question concisely in plain cricket language using ONLY the provided JSON match data. Never invent scores, players, or stats. If the requested information is not in the JSON, clearly state that it is not available.';

  return generateGeminiText({
    systemInstruction,
    contents: [
      {
        role: 'user',
        parts: [{ text: `Match Data:\n${JSON.stringify(context)}\n\nQuestion: ${question}` }],
      },
    ],
  });
}

export async function generateBallCommentary(ball) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || !ball) return null;

  const ballData = {
    over: `${ball.over}.${ball.ball}`,
    runs: ball.runs,
    extras: ball.extras,
    totalRuns: ball.totalRuns,
    wicket: ball.wicket,
    deliveryType: ball.deliveryType,
  };

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Write ONE short, punchy cricket commentary line using ONLY this ball data (do not invent player names or scores): ${JSON.stringify(
                  ballData
                )}`,
              },
            ],
          },
        ],
      }),
    }
  );

  if (!response.ok) return null;
  const data = await response.json().catch(() => null);
  return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
}

export async function generateInningsSummary(match, balls = []) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || !match) return null;

  const summaryData = {
    teams: `${match.teamA} vs ${match.teamB}`,
    innings: match.currentInnings,
    totalRuns: match.currentRuns,
    wickets: match.currentWickets,
    legalBalls: match.legalBalls,
    fours: balls.filter((b) => b.runs === 4).length,
    sixes: balls.filter((b) => b.runs === 6).length,
  };

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Provide an innings summary with exactly 3 short bullet-point highlights using ONLY this JSON data (do not invent player names or extra stats): ${JSON.stringify(
                  summaryData
                )}`,
              },
            ],
          },
        ],
      }),
    }
  );

  if (!response.ok) return null;
  const data = await response.json().catch(() => null);
  return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
}
