import { Link } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';

export function NotFoundPage() {
  return (
    <div className="container" style={{ maxWidth: 520, textAlign: 'center', paddingTop: '2.5rem' }}>
      <Card padding="lg" elevated>
        <h1 style={{ fontSize: '2.25rem', fontWeight: 800 }}>404</h1>
        <p style={{ color: 'var(--text-muted)', margin: '0.5rem 0 1.5rem' }}>
          The page you are looking for does not exist in Krikbuzz Live.
        </p>
        <Link to="/">
          <Button variant="primary">Back to Home</Button>
        </Link>
      </Card>
    </div>
  );
}
