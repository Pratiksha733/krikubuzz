import { useState } from 'react';
import { Activity, Bot, RefreshCw, Send, Trash2, Users } from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { SectionHeading } from '../components/common/SectionHeading';
import { StatusBadge } from '../components/common/StatusBadge';
import {
  analyzeCricketEntity,
  getLiveMatchAnalysis,
  searchCricketFallback,
  sendCricketChat,
} from '../services/aiService';
import aiCompanionImg from '../assets/ai-companion.jpg';
import './AIAssistantPage.css';

const TABS = [
  { id: 'chat', label: 'Cricket Chat', icon: Bot },
  { id: 'live', label: 'Live Match AI', icon: Activity },
  { id: 'analysis', label: 'Player & Match Analysis', icon: Users },
];

const CHAT_SUGGESTIONS = [
  'Explain Duckworth-Lewis (DLS) method simply',
  'What is a Powerplay in T20 cricket?',
  'Difference between Strike Rate and Economy Rate',
];

export function AIAssistantPage() {
  const [activeTab, setActiveTab] = useState('chat');

  // Feature 1: Cricket Chat state
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [lastUserMessage, setLastUserMessage] = useState('');

  // Feature 2: Live Match AI state
  const [matchIdInput, setMatchIdInput] = useState('demo-t20-01');
  const [liveResult, setLiveResult] = useState(null);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState('');

  // Feature 3: Player & Match Analysis state
  const [analysisType, setAnalysisType] = useState('player');
  const [query, setQuery] = useState('');
  const [secondaryQuery, setSecondaryQuery] = useState('');
  const [analysisResult, setAnalysisResult] = useState(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState('');

  const handleSendChat = async (text) => {
    const trimmed = text.trim();
    if (!trimmed || chatLoading) return;

    const history = chatMessages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      text: m.text,
    }));

    setChatMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: trimmed }]);
    setLastUserMessage(trimmed);
    setChatInput('');
    setChatError('');
    setChatLoading(true);

    try {
      const data = await sendCricketChat(trimmed, history);
      setChatMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: data.reply },
      ]);
    } catch (err) {
      setChatError(err.message || 'Failed to get AI response.');
      if (err.status === 429 || err.status === 502 || err.status === 503) {
        try {
          const searchRes = await searchCricketFallback(trimmed);
          const items = searchRes?.results?.data || [];
          if (items.length > 0) {
            const summary = items
              .slice(0, 4)
              .map((it) => `• ${it.name || it.title || it.id}`)
              .join('\n');
            setChatMessages((prev) => [
              ...prev,
              {
                id: `s-${Date.now()}`,
                role: 'assistant',
                text: `AI is temporarily unavailable, but here are matching OpenCricket search results:\n${summary}`,
              },
            ]);
          }
        } catch {
          // Ignore fallback search errors
        }
      }
    } finally {
      setChatLoading(false);
    }
  };

  const handleLiveAnalysis = async (e) => {
    e.preventDefault();
    if (!matchIdInput.trim() || liveLoading) return;
    setLiveLoading(true);
    setLiveError('');
    try {
      const data = await getLiveMatchAnalysis(matchIdInput.trim());
      setLiveResult(data);
    } catch (err) {
      setLiveError(err.message || 'Unable to analyze live match.');
      setLiveResult(null);
    } finally {
      setLiveLoading(false);
    }
  };

  const handleRunAnalysis = async (e) => {
    e.preventDefault();
    if (!query.trim() || analysisLoading) return;
    setAnalysisLoading(true);
    setAnalysisError('');
    try {
      const data = await analyzeCricketEntity({
        type: analysisType,
        query: query.trim(),
        secondaryQuery: analysisType === 'team' ? secondaryQuery.trim() : undefined,
      });
      setAnalysisResult(data);
    } catch (err) {
      setAnalysisError(err.message || 'Unable to generate analysis.');
      setAnalysisResult(null);
    } finally {
      setAnalysisLoading(false);
    }
  };

  return (
    <div className="container kb-ai-hub">
      <SectionHeading
        title="Gemini AI Cricket Assistant"
        subtitle="Cricket Q&A, live match intelligence, and player/team analysis"
        badge={<StatusBadge label="Gemini Powered" variant="success" />}
      />

      <div className="kb-ai-hub__tabs" role="tablist">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              className={`kb-ai-hub__tab ${activeTab === t.id ? 'kb-ai-hub__tab--active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              <Icon size={16} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'chat' && (
        <div className="kb-ai-layout">
          <Card className="kb-ai-sidebar" padding="md">
            <img
              src={aiCompanionImg}
              alt="Krikbuzz Gemini AI Cricket Companion"
              className="kb-ai-sidebar__img"
            />
            <h3 className="kb-ai-sidebar__title">Gemini Cricket Companion</h3>
            <p className="kb-ai-sidebar__desc">
              Ask about cricket rules, formats, players, teams, or match situations.
            </p>
            <div className="kb-ai-sidebar__prompts">
              {CHAT_SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="kb-ai-prompt-card"
                  disabled={chatLoading}
                  onClick={() => handleSendChat(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </Card>

          <Card className="kb-ai-hub__panel" padding="none">
            <div className="kb-ai-hub__toolbar">
              <span className="kb-ai-hub__toolbar-title">Cricket Chat</span>
              {chatMessages.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setChatMessages([]);
                    setChatError('');
                  }}
                >
                  <Trash2 size={15} /> Clear
                </Button>
              )}
            </div>

            <div className="kb-ai-hub__messages">
              {chatMessages.length === 0 ? (
                <div className="kb-ai-empty-state">
                  <Bot size={28} className="kb-ai-empty-state__icon" />
                  <p>Select a suggested question on the left or type your own below.</p>
                </div>
              ) : (
                chatMessages.map((m) => (
                  <div key={m.id} className={`kb-ai-hub__msg kb-ai-hub__msg--${m.role}`}>
                    <span className="kb-ai-hub__role">{m.role === 'user' ? 'You' : 'Gemini AI'}</span>
                    <p>{m.text}</p>
                  </div>
                ))
              )}
              {chatLoading && <div className="kb-ai-hub__typing">Gemini is thinking...</div>}
              {chatError && (
                <div className="kb-ai-hub__error" role="alert">
                  <span>{chatError}</span>
                  {lastUserMessage && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleSendChat(lastUserMessage)}
                    >
                      <RefreshCw size={14} /> Retry
                    </Button>
                  )}
                </div>
              )}
            </div>

            <form
              className="kb-ai-hub__form"
              onSubmit={(e) => {
                e.preventDefault();
                handleSendChat(chatInput);
              }}
            >
              <input
                type="text"
                className="kb-ai-hub__input"
                placeholder="Ask a cricket question..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                disabled={chatLoading}
              />
              <Button type="submit" variant="primary" disabled={!chatInput.trim() || chatLoading}>
                <Send size={16} />
              </Button>
            </form>
          </Card>
        </div>
      )}

      {activeTab === 'live' && (
        <Card className="kb-ai-hub__section" padding="lg">
          <form className="kb-ai-hub__inline-form" onSubmit={handleLiveAnalysis}>
            <input
              type="text"
              className="kb-ai-hub__input"
              value={matchIdInput}
              onChange={(e) => setMatchIdInput(e.target.value)}
              placeholder="Enter Match ID (e.g. demo-t20-01)"
            />
            <Button type="submit" variant="primary" disabled={liveLoading || !matchIdInput.trim()}>
              {liveLoading ? 'Analyzing...' : 'Analyze Live Match'}
            </Button>
          </form>

          {liveError && (
            <div className="kb-ai-hub__error" role="alert">
              {liveError}
            </div>
          )}

          {liveResult && (
            <div className="kb-ai-hub__result">
              <div className="kb-ai-hub__stats-box">
                <h4>Verified Match Stats</h4>
                <p className="mono">
                  {liveResult.matchStats.teams} • {liveResult.matchStats.score} (
                  {liveResult.matchStats.overs} ov) • {liveResult.matchStats.status}
                </p>
              </div>
              <div className="kb-ai-hub__analysis-box">
                <h4>AI Match Commentary & Turning Points</h4>
                <p>{liveResult.analysis}</p>
              </div>
            </div>
          )}
        </Card>
      )}

      {activeTab === 'analysis' && (
        <Card className="kb-ai-hub__section" padding="lg">
          <form className="kb-ai-hub__analysis-form" onSubmit={handleRunAnalysis}>
            <div className="kb-ai-hub__mode-row">
              {['player', 'team', 'match'].map((mode) => (
                <Button
                  key={mode}
                  type="button"
                  variant={analysisType === mode ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => setAnalysisType(mode)}
                >
                  {mode === 'player'
                    ? 'Player Profile'
                    : mode === 'team'
                    ? 'Team Comparison'
                    : 'Match Preview / Summary'}
                </Button>
              ))}
            </div>

            <div className="kb-ai-hub__inline-form">
              <input
                type="text"
                className="kb-ai-hub__input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  analysisType === 'player'
                    ? 'Enter player name (e.g. Virat Kohli)'
                    : analysisType === 'team'
                    ? 'Team A (e.g. India)'
                    : 'Enter match (e.g. India vs Australia T20)'
                }
              />
              {analysisType === 'team' && (
                <input
                  type="text"
                  className="kb-ai-hub__input"
                  value={secondaryQuery}
                  onChange={(e) => setSecondaryQuery(e.target.value)}
                  placeholder="Team B (e.g. Australia)"
                />
              )}
              <Button type="submit" variant="primary" disabled={analysisLoading || !query.trim()}>
                {analysisLoading ? 'Generating...' : 'Analyze'}
              </Button>
            </div>
          </form>

          {analysisError && (
            <div className="kb-ai-hub__error" role="alert">
              {analysisError}
            </div>
          )}

          {analysisResult && (
            <div className="kb-ai-hub__analysis-box">
              <h4>AI {analysisResult.type.toUpperCase()} Analysis</h4>
              <p>{analysisResult.analysis}</p>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
