import { useState } from 'react';
import { Bot, Mic, MicOff, Send, Square, Trash2, Volume2 } from 'lucide-react';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { StatusBadge } from '../common/StatusBadge';
import { askMatchAI } from '../../services/aiService';
import './AskMatchAI.css';

const SUGGESTED_QUESTIONS = [
  'What is the current score?',
  'How many wickets have fallen?',
  'What happened in the previous over?',
  'How many runs were scored in the last over?',
];

const WELCOME_MESSAGE = {
  id: 'ai-welcome',
  role: 'assistant',
  text: 'Hi! I am the Krikbuzz AI Match Companion. Ask me about the current score, wickets, or recent overs.',
};

export function AskMatchAI({ matchId = 'demo-t20-01' }) {
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [question, setQuestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const SpeechRecognition =
    typeof window !== 'undefined' &&
    (window.SpeechRecognition || window.webkitSpeechRecognition);

  const handleVoiceInput = () => {
    if (!SpeechRecognition || isListening) return;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    setIsListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) setQuestion(transcript);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const speakText = (text) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const handleAsk = async (text) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setQuestion('');
    setIsLoading(true);

    try {
      const data = await askMatchAI(matchId, trimmed);
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now() + 1}`, role: 'assistant', text: data.answer },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now() + 1}`,
          role: 'assistant',
          text: err.message || 'Unable to get an AI response right now.',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="kb-ai" padding="none">
      <div className="kb-ai__header">
        <div className="kb-ai__identity">
          <span className="kb-ai__avatar">
            <Bot size={18} />
          </span>
          <div>
            <h3 className="kb-ai__title">Ask the Match AI</h3>
            <span className="kb-ai__subtitle">AI Match Companion</span>
          </div>
        </div>
        <div className="kb-ai__actions">
          <StatusBadge label={isLoading ? 'Thinking...' : 'Online'} variant="info" />
          {messages.length > 1 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMessages([WELCOME_MESSAGE])}
              aria-label="Clear conversation"
            >
              <Trash2 size={15} />
            </Button>
          )}
        </div>
      </div>

      <div className="kb-ai__suggestions">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            className="kb-ai__chip"
            disabled={isLoading}
            onClick={() => handleAsk(q)}
          >
            {q}
          </button>
        ))}
      </div>

      <div className="kb-ai__messages">
        {messages.map((msg) => (
          <div key={msg.id} className={`kb-ai__msg kb-ai__msg--${msg.role}`}>
            <span className="kb-ai__role">
              {msg.role === 'assistant' ? 'AI Companion' : 'You'}
            </span>
            <p className="kb-ai__text">{msg.text}</p>
            {msg.role === 'assistant' && 'speechSynthesis' in window && (
              <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.35rem' }}>
                <Button variant="ghost" size="sm" onClick={() => speakText(msg.text)} aria-label="Read answer aloud">
                  <Volume2 size={14} /> Listen
                </Button>
                <Button variant="ghost" size="sm" onClick={stopSpeaking} aria-label="Stop reading">
                  <Square size={12} /> Stop
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>

      <form
        className="kb-ai__form"
        onSubmit={(e) => {
          e.preventDefault();
          handleAsk(question);
        }}
      >
        <label htmlFor="ask-ai-input" className="sr-only">
          Ask a match question
        </label>
        <input
          id="ask-ai-input"
          type="text"
          className="kb-ai__input"
          placeholder="Ask about the match situation..."
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          disabled={isLoading}
        />
        {SpeechRecognition && (
          <Button
            type="button"
            variant="secondary"
            onClick={handleVoiceInput}
            disabled={isLoading || isListening}
            aria-label="Ask with voice"
          >
            {isListening ? <MicOff size={16} /> : <Mic size={16} />}
          </Button>
        )}
        <Button type="submit" variant="primary" disabled={!question.trim() || isLoading}>
          <Send size={16} />
        </Button>
      </form>
    </Card>
  );
}
