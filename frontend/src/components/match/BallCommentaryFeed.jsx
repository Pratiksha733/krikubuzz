import { Card } from '../common/Card';
import { SectionHeading } from '../common/SectionHeading';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState, LoadingState } from '../common/StateFeedback';
import './BallCommentaryFeed.css';

function getOutcomeBadge(item) {
  if (item.isWicket) return { label: 'W', cls: 'wicket' };
  if (item.type === 'six') return { label: '6', cls: 'six' };
  if (item.type === 'boundary') return { label: '4', cls: 'boundary' };
  if (item.extras) return { label: item.extras, cls: 'extra' };
  if (item.runs === 0) return { label: '0', cls: 'dot' };
  return { label: String(item.runs), cls: 'runs' };
}

export function BallCommentaryFeed({ commentary = [], isLoading = false }) {
  if (isLoading) {
    return <LoadingState message="Loading ball-by-ball commentary..." />;
  }

  return (
    <div className="kb-commentary">
      <SectionHeading
        title="Ball-by-Ball Commentary"
        subtitle="Newest deliveries appear at the top"
        badge={<StatusBadge label="Demo Fixture" variant="neutral" />}
      />

      {commentary.length === 0 ? (
        <EmptyState
          title="No deliveries recorded yet"
          description="Ball-by-ball updates will appear here once play begins."
        />
      ) : (
        <div className="kb-commentary__list">
          {commentary.map((item) => {
            const outcome = getOutcomeBadge(item);
            return (
              <Card
                key={item.id}
                className={`kb-ball-card kb-ball-card--${outcome.cls}`}
                padding="sm"
              >
                <div className="kb-ball-card__left">
                  <span className="kb-ball-card__over mono">{item.over}</span>
                  <span className={`kb-ball-card__pill kb-ball-card__pill--${outcome.cls} mono`}>
                    {outcome.label}
                  </span>
                </div>
                <div className="kb-ball-card__body">
                  <p className="kb-ball-card__desc">{item.description}</p>
                  {item.aiNote && <p className="kb-ball-card__ai">{item.aiNote}</p>}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
