import { AlertCircle, Inbox, Loader2 } from 'lucide-react';
import { Button } from './Button';
import './StateFeedback.css';

export function LoadingState({ message = 'Loading match data...' }) {
  return (
    <div className="kb-state" role="status" aria-live="polite">
      <Loader2 className="kb-state__icon kb-state__spinner" size={28} />
      <p className="kb-state__title">{message}</p>
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', description, actionLabel, onAction }) {
  return (
    <div className="kb-state">
      <Inbox className="kb-state__icon" size={30} />
      <p className="kb-state__title">{title}</p>
      {description && <p className="kb-state__desc">{description}</p>}
      {actionLabel && onAction && (
        <Button variant="secondary" size="sm" onClick={onAction} className="kb-state__btn">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'Unable to load this section right now.',
  onRetry,
}) {
  return (
    <div className="kb-state kb-state--error" role="alert">
      <AlertCircle className="kb-state__icon kb-state__icon--error" size={30} />
      <p className="kb-state__title">{title}</p>
      {description && <p className="kb-state__desc">{description}</p>}
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} className="kb-state__btn">
          Try again
        </Button>
      )}
    </div>
  );
}
