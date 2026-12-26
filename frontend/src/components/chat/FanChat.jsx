import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Send } from 'lucide-react';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState, ErrorState, LoadingState } from '../common/StateFeedback';
import { getChatHistory, sendChatMessage } from '../../services/chatService';
import { useMatchRealtime } from '../../hooks/useMatchRealtime';
import './FanChat.css';

export function FanChat({ matchId = 'demo-t20-01' }) {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const bottomRef = useRef(null);

  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('krikbuzz_user') || 'null');
    } catch {
      return null;
    }
  })();

  const appendMessage = useCallback((incoming) => {
    setMessages((prev) => {
      if (prev.some((m) => m.id === incoming.id)) return prev;
      return [...prev, incoming];
    });
  }, []);

  const { connectionStatus } = useMatchRealtime(matchId, appendMessage);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const history = await getChatHistory(matchId);
        if (active) setMessages(history);
      } catch (err) {
        if (active) setLoadError(err.message);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [matchId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;

    if (!localStorage.getItem('krikbuzz_token')) {
      setFeedback({ type: 'error', text: 'Please log in to send messages in Fan Chat.' });
      return;
    }

    setIsSending(true);
    setFeedback(null);
    try {
      const saved = await sendChatMessage(matchId, trimmed);
      appendMessage(saved);
      setInput('');
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to send message.' });
    } finally {
      setIsSending(false);
    }
  };

  if (isLoading) {
    return <LoadingState message="Loading fan chat..." />;
  }

  if (loadError) {
    return <ErrorState title="Could not load fan chat" description={loadError} />;
  }

  const statusVariant =
    connectionStatus === 'connected'
      ? 'success'
      : connectionStatus === 'connecting'
      ? 'warning'
      : 'danger';

  return (
    <Card className="kb-chat" padding="none">
      <div className="kb-chat__header">
        <div>
          <h3 className="kb-chat__title">Match Fan Chat</h3>
          <span className="kb-chat__subtitle">
            {currentUser ? `Signed in as ${currentUser.name}` : 'Log in to join the conversation'}
          </span>
        </div>
        <StatusBadge label={connectionStatus} variant={statusVariant} dot />
      </div>

      <div className="kb-chat__messages">
        {messages.length === 0 ? (
          <EmptyState
            title="No messages yet"
            description="Be the first fan to comment on this match."
          />
        ) : (
          messages.map((msg) => {
            const isSelf = currentUser && msg.userId === currentUser.id;
            const timeLabel = msg.createdAt
              ? new Date(msg.createdAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '';
            return (
              <div
                key={msg.id}
                className={`kb-chat__msg ${isSelf ? 'kb-chat__msg--self' : ''}`}
              >
                <div className="kb-chat__msg-meta">
                  <span className="kb-chat__sender">{msg.sender}</span>
                  <span className="kb-chat__time mono">{timeLabel}</span>
                </div>
                <p className="kb-chat__text">{msg.text}</p>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {feedback && (
        <div className={`kb-chat__feedback kb-chat__feedback--${feedback.type}`} role="alert">
          <AlertTriangle size={15} />
          <span>{feedback.text}</span>
        </div>
      )}

      <form className="kb-chat__form" onSubmit={handleSend}>
        <label htmlFor="fan-chat-input" className="sr-only">
          Message
        </label>
        <input
          id="fan-chat-input"
          type="text"
          className="kb-chat__input"
          placeholder="Share your thoughts on the match..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={280}
          disabled={isSending}
        />
        <Button type="submit" variant="primary" size="md" disabled={!input.trim() || isSending}>
          <Send size={16} />
          <span className="kb-chat__send-label">{isSending ? 'Sending...' : 'Send'}</span>
        </Button>
      </form>
    </Card>
  );
}
