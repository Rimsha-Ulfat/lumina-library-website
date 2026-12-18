import { useLocation, useNavigate } from 'react-router-dom';
import { BookMarked, CheckCircle2, Info, Search } from 'lucide-react';
import { getLastConfirmation } from '../context/LibraryContext';
import { Badge, Button, Card } from '../components/ui';
import './ConfirmActionPage.css';

export function ConfirmActionPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const receipt = location.state?.receipt || getLastConfirmation();

  if (!receipt) {
    return (
      <div className="confirm-page">
        <Card padding="lg">
          <div className="confirm-empty" role="status">
            <Info size={32} color="var(--color-info)" aria-hidden="true" />
            <h1 style={{ margin: 0 }}>No recent confirmation</h1>
            <p style={{ margin: 0, color: 'var(--color-text-muted)', maxWidth: '460px' }}>
              Select a book from the catalog to borrow or reserve it, and your confirmation summary will appear here.
            </p>
            <div className="confirm-actions">
              <Button
                variant="primary"
                leftIcon={<Search size={18} />}
                onClick={() => navigate('/search')}
              >
                Continue browsing
              </Button>
              <Button
                variant="secondary"
                leftIcon={<BookMarked size={18} />}
                onClick={() => navigate('/my-books')}
              >
                Go to My Books
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  const isBorrow = receipt.action === 'Borrow';

  return (
    <div className="confirm-page">
      <Card padding="lg">
        <div className="confirm-banner" role="status">
          <CheckCircle2 className="confirm-banner__icon" size={28} aria-hidden="true" />
          <div>
            <h1 className="confirm-banner__title">
              {isBorrow ? 'Book Borrowed Successfully' : 'Book Reserved Successfully'}
            </h1>
            <p className="confirm-banner__subtitle">
              {isBorrow
                ? 'Your loan is confirmed. Please return or renew this book on or before the due date.'
                : 'Your reservation is recorded. You will be notified as soon as a copy is returned.'}
            </p>
          </div>
        </div>

        <dl className="confirm-details">
          <div className="confirm-details__item">
            <dt className="confirm-details__label">Book title</dt>
            <dd className="confirm-details__value">{receipt.bookTitle}</dd>
          </div>

          <div className="confirm-details__item">
            <dt className="confirm-details__label">Action taken</dt>
            <dd className="confirm-details__value">
              <Badge
                variant={isBorrow ? 'issued' : 'reserved'}
                label={isBorrow ? 'Borrowed' : 'Reserved'}
              />
            </dd>
          </div>

          <div className="confirm-details__item">
            <dt className="confirm-details__label">
              {isBorrow ? 'Due date (14-day loan)' : 'Reservation status'}
            </dt>
            <dd className="confirm-details__value">
              {isBorrow
                ? receipt.dueDate
                : 'Reserved — awaiting next available copy'}
            </dd>
          </div>

          <div className="confirm-details__item">
            <dt className="confirm-details__label">Reference number</dt>
            <dd className="confirm-details__value">{receipt.referenceNumber}</dd>
          </div>

          <div className="confirm-details__item">
            <dt className="confirm-details__label">Shelf location</dt>
            <dd className="confirm-details__value">{receipt.shelfLocation}</dd>
          </div>

          <div className="confirm-details__item">
            <dt className="confirm-details__label">Date recorded</dt>
            <dd className="confirm-details__value">{receipt.actionDate}</dd>
          </div>
        </dl>

        <div className="confirm-actions">
          <Button
            variant="primary"
            size="lg"
            leftIcon={<BookMarked size={18} />}
            onClick={() => navigate('/my-books')}
          >
            Go to My Books
          </Button>
          <Button
            variant="secondary"
            size="lg"
            leftIcon={<Search size={18} />}
            onClick={() => navigate('/search')}
          >
            Continue browsing
          </Button>
        </div>
      </Card>
    </div>
  );
}
