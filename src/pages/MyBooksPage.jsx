import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookMarked,
  BookOpen,
  CheckCircle2,
  Clock,
  Heart,
  RefreshCw,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { addDaysToISODate, useLibrary } from '../context/LibraryContext';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, Dialog } from '../components/ui';
import { BookCover } from '../components/catalog/BookCover';
import {
  MAX_BORROWED_BOOKS,
  calculateFineAmount,
  calculateOverdueDays,
  getBookBadgeProps,
  getUserLoanSummary,
} from '../utils/catalog';
import './MyBooksPage.css';

const VALID_TABS = ['borrowed', 'reserved', 'wishlist'];

function formatCountdown(daysUntilDue) {
  if (daysUntilDue === null) return '';
  if (daysUntilDue < 0) {
    const daysLate = Math.abs(daysUntilDue);
    return `Overdue by ${daysLate} ${daysLate === 1 ? 'day' : 'days'}`;
  }
  if (daysUntilDue === 0) return 'Due today';
  return `Due in ${daysUntilDue} ${daysUntilDue === 1 ? 'day' : 'days'}`;
}

export function MyBooksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    books,
    loans,
    getUserWishlistIds,
    hasWaitingReservation,
    renewLoan,
    cancelReservation,
    toggleWishlist,
  } = useLibrary();
  const { showToast } = useToast();

  const rawTab = searchParams.get('tab') || 'borrowed';
  const activeTab = VALID_TABS.includes(rawTab) ? rawTab : 'borrowed';

  const [renewTarget, setRenewTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const bookMap = useMemo(() => new Map(books.map((b) => [b.id, b])), [books]);

  const { activeBorrowed, overdueLoans, dueSoonLoans } = useMemo(
    () => getUserLoanSummary(loans, books, user?.id),
    [loans, books, user?.id]
  );

  const reservedItems = useMemo(
    () =>
      loans
        .filter(
          (l) =>
            l.userId === user?.id && l.status === 'Reserved' && !l.returnedAt
        )
        .map((res) => ({ ...res, book: bookMap.get(res.bookId) || null }))
        .filter((res) => res.book !== null),
    [loans, user?.id, bookMap]
  );

  const wishlistBooks = useMemo(() => {
    const ids = getUserWishlistIds(user?.id);
    return ids.map((id) => bookMap.get(String(id))).filter(Boolean);
  }, [getUserWishlistIds, user?.id, bookMap]);

  const selectTab = (tab) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next);
  };

  const borrowedCount = activeBorrowed.length;
  const progressPercent = Math.min(
    100,
    Math.round((borrowedCount / MAX_BORROWED_BOOKS) * 100)
  );

  const getRenewState = (loan) => {
    if (loan.renewed) {
      return {
        allowed: false,
        reason: 'Already renewed once (maximum 1 renewal per loan).',
      };
    }
    const daysOverdue = calculateOverdueDays(loan.dueDate);
    if (daysOverdue > 0) {
      return {
        allowed: false,
        reason: 'Overdue books cannot be renewed. Return the book and pay any fine.',
      };
    }
    if (hasWaitingReservation(loan.bookId, user?.id)) {
      return {
        allowed: false,
        reason: 'Cannot renew because another student has a reservation waiting.',
      };
    }
    return { allowed: true, reason: '' };
  };

  const handleConfirmRenew = async () => {
    if (!renewTarget || !user?.id) return;
    setIsProcessing(true);
    try {
      const result = await renewLoan({ loanId: renewTarget.id, userId: user.id });
      if (!result.ok) {
        showToast({
          variant: 'error',
          title: 'Renewal blocked',
          message: result.error,
        });
        setRenewTarget(null);
        return;
      }

      showToast({
        variant: 'success',
        title: 'Loan renewed',
        message: `"${renewTarget.book.title}" is now due on ${result.loan.dueDate}.`,
      });
      setRenewTarget(null);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget || !user?.id) return;
    setIsProcessing(true);
    try {
      const result = await cancelReservation({
        loanId: cancelTarget.id,
        userId: user.id,
      });
      if (!result.ok) {
        showToast({
          variant: 'error',
          title: 'Could not cancel reservation',
          message: result.error,
        });
        setCancelTarget(null);
        return;
      }

      showToast({
        variant: 'info',
        title: 'Reservation cancelled',
        message: `Your reservation for "${cancelTarget.book.title}" was cancelled.`,
      });
      setCancelTarget(null);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRemoveWishlist = (book) => {
    if (!user?.id) return;
    toggleWishlist({ bookId: book.id, userId: user.id });
    showToast({
      variant: 'info',
      title: 'Removed from wishlist',
      message: `"${book.title}" was removed from your wishlist.`,
    });
  };

  return (
    <div className="my-books">
      <div className="my-books__header">
        <div>
          <h1 className="my-books__title">My Books</h1>
          <p className="my-books__subtitle">
            Manage your borrowed books, reservations, and saved wishlist.
          </p>
        </div>
        <Button
          variant="primary"
          leftIcon={<Search size={18} />}
          onClick={() => navigate('/search')}
        >
          Browse Catalog
        </Button>
      </div>

      {/* Summary Bar */}
      <Card padding="md">
        <div className="my-books-summary">
          <div className="my-books-summary__progress-wrap">
            <p className="my-books-summary__count">
              {borrowedCount} of {MAX_BORROWED_BOOKS} books borrowed
            </p>
            <div
              className="my-books-summary__track"
              role="progressbar"
              aria-label="Borrowed books out of 3 maximum"
              aria-valuenow={borrowedCount}
              aria-valuemin={0}
              aria-valuemax={MAX_BORROWED_BOOKS}
            >
              <div
                className={`my-books-summary__fill ${
                  borrowedCount >= MAX_BORROWED_BOOKS ? 'my-books-summary__fill--full' : ''
                }`.trim()}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="my-books-summary__badges">
            <Badge
              variant={dueSoonLoans.length > 0 ? 'warning' : 'neutral'}
              icon={Clock}
              label={`${dueSoonLoans.length} due soon`}
            />
            <Badge
              variant={overdueLoans.length > 0 ? 'overdue' : 'available'}
              label={`${overdueLoans.length} overdue`}
            />
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <div className="tabs-bar" role="tablist" aria-label="My Books sections">
        <button
          type="button"
          role="tab"
          id="tab-borrowed"
          aria-selected={activeTab === 'borrowed'}
          aria-controls="panel-borrowed"
          className={`tab-btn ${activeTab === 'borrowed' ? 'tab-btn--active' : ''}`.trim()}
          onClick={() => selectTab('borrowed')}
        >
          <BookOpen size={18} aria-hidden="true" />
          <span>Borrowed</span>
          <span className="tab-btn__count">{activeBorrowed.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          id="tab-reserved"
          aria-selected={activeTab === 'reserved'}
          aria-controls="panel-reserved"
          className={`tab-btn ${activeTab === 'reserved' ? 'tab-btn--active' : ''}`.trim()}
          onClick={() => selectTab('reserved')}
        >
          <Clock size={18} aria-hidden="true" />
          <span>Reserved</span>
          <span className="tab-btn__count">{reservedItems.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          id="tab-wishlist"
          aria-selected={activeTab === 'wishlist'}
          aria-controls="panel-wishlist"
          className={`tab-btn ${activeTab === 'wishlist' ? 'tab-btn--active' : ''}`.trim()}
          onClick={() => selectTab('wishlist')}
        >
          <Heart size={18} aria-hidden="true" />
          <span>Wishlist</span>
          <span className="tab-btn__count">{wishlistBooks.length}</span>
        </button>
      </div>

      {/* Borrowed Tab */}
      {activeTab === 'borrowed' && (
        <section
          id="panel-borrowed"
          role="tabpanel"
          aria-labelledby="tab-borrowed"
          className="loans-list"
        >
          {activeBorrowed.length === 0 ? (
            <Card padding="lg">
              <div className="empty-tab" role="status">
                <span className="empty-tab__icon" aria-hidden="true">
                  <BookMarked size={28} />
                </span>
                <h2 style={{ margin: 0 }}>No borrowed books</h2>
                <p style={{ margin: 0, color: 'var(--color-text-muted)', maxWidth: '420px' }}>
                  You do not have any borrowed books right now. Search the catalog to borrow up to 3 books.
                </p>
                <Button variant="accent" onClick={() => navigate('/search')}>
                  Browse books
                </Button>
              </div>
            </Card>
          ) : (
            activeBorrowed.map((loan) => {
              const daysOverdue = calculateOverdueDays(loan.dueDate);
              const fineSoFar = calculateFineAmount(daysOverdue, loan.finePerDay);
              const isOverdue = daysOverdue > 0;
              const isDueSoon = !isOverdue && loan.daysUntilDue <= 3;
              const renewState = getRenewState(loan);

              const badgeProps = isOverdue
                ? { variant: 'overdue', label: 'Overdue' }
                : isDueSoon
                ? { variant: 'warning', icon: Clock, label: 'Due soon' }
                : { variant: 'available', icon: CheckCircle2, label: 'On time' };

              const countdownClass = isOverdue
                ? 'loan-card__countdown--overdue'
                : isDueSoon
                ? 'loan-card__countdown--soon'
                : 'loan-card__countdown--ok';

              return (
                <Card key={loan.id} as="article" padding="md">
                  <div className="loan-card__layout">
                    <BookCover
                      size="sm"
                      title={loan.book.title}
                      category={loan.book.category}
                      gradient={loan.book.coverGradient}
                    />

                    <div className="loan-card__content">
                      <div className="loan-card__top">
                        <div>
                          <Link
                            to={`/books/${loan.book.id}`}
                            className="loan-card__title-link"
                          >
                            <h2 className="loan-card__title">{loan.book.title}</h2>
                          </Link>
                          <p className="loan-card__author">{loan.book.author}</p>
                        </div>
                        <Badge
                          variant={badgeProps.variant}
                          icon={badgeProps.icon}
                          label={badgeProps.label}
                        />
                      </div>

                      <div className="loan-card__meta">
                        <span>
                          Borrowed: <strong>{loan.borrowedAt}</strong>
                        </span>
                        <span>
                          Due date: <strong>{loan.dueDate}</strong>
                        </span>
                        <span className={`loan-card__countdown ${countdownClass}`}>
                          {formatCountdown(loan.daysUntilDue)}
                        </span>
                      </div>

                      {isOverdue && (
                        <div className="loan-card__fine-note">
                          <AlertTriangle size={16} aria-hidden="true" />
                          <span>
                            Fine so far: Rs. {fineSoFar} ({loan.finePaid ? 'Paid' : 'Unpaid'})
                          </span>
                          {!loan.finePaid && (
                            <Link to="/fines" style={{ marginLeft: '8px', fontWeight: 600 }}>
                              Go to Fines
                            </Link>
                          )}
                        </div>
                      )}

                      <div className="loan-card__actions">
                        <Button
                          variant={renewState.allowed ? 'accent' : 'secondary'}
                          disabled={!renewState.allowed}
                          leftIcon={<RefreshCw size={16} />}
                          onClick={() => setRenewTarget(loan)}
                        >
                          Renew (+14 days)
                        </Button>
                        {!renewState.allowed && (
                          <p className="loan-card__disabled-reason">{renewState.reason}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </section>
      )}

      {/* Reserved Tab */}
      {activeTab === 'reserved' && (
        <section
          id="panel-reserved"
          role="tabpanel"
          aria-labelledby="tab-reserved"
          className="loans-list"
        >
          {reservedItems.length === 0 ? (
            <Card padding="lg">
              <div className="empty-tab" role="status">
                <span className="empty-tab__icon" aria-hidden="true">
                  <Clock size={28} />
                </span>
                <h2 style={{ margin: 0 }}>No active reservations</h2>
                <p style={{ margin: 0, color: 'var(--color-text-muted)', maxWidth: '420px' }}>
                  When all copies of a book are issued, you can reserve it from its Book Details page.
                </p>
                <Button variant="accent" onClick={() => navigate('/search')}>
                  Browse books
                </Button>
              </div>
            </Card>
          ) : (
            reservedItems.map((res) => (
              <Card key={res.id} as="article" padding="md">
                <div className="loan-card__layout">
                  <BookCover
                    size="sm"
                    title={res.book.title}
                    category={res.book.category}
                    gradient={res.book.coverGradient}
                  />

                  <div className="loan-card__content">
                    <div className="loan-card__top">
                      <div>
                        <Link
                          to={`/books/${res.book.id}`}
                          className="loan-card__title-link"
                        >
                          <h2 className="loan-card__title">{res.book.title}</h2>
                        </Link>
                        <p className="loan-card__author">{res.book.author}</p>
                      </div>
                      <Badge variant="reserved" label="Reserved" />
                    </div>

                    <div className="loan-card__meta">
                      <span>
                        Reserved on: <strong>{res.reservedAt}</strong>
                      </span>
                      <span>
                        Shelf location: <strong>{res.book.shelfLocation}</strong>
                      </span>
                      {res.referenceNumber && (
                        <span>
                          Ref: <strong>{res.referenceNumber}</strong>
                        </span>
                      )}
                    </div>

                    <div className="loan-card__actions">
                      <Button
                        variant="secondary"
                        leftIcon={<XCircle size={16} />}
                        onClick={() => setCancelTarget(res)}
                      >
                        Cancel reservation
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            ))
          )}
        </section>
      )}

      {/* Wishlist Tab */}
      {activeTab === 'wishlist' && (
        <section
          id="panel-wishlist"
          role="tabpanel"
          aria-labelledby="tab-wishlist"
        >
          {wishlistBooks.length === 0 ? (
            <Card padding="lg">
              <div className="empty-tab" role="status">
                <span className="empty-tab__icon" aria-hidden="true">
                  <Heart size={28} />
                </span>
                <h2 style={{ margin: 0 }}>Your wishlist is empty</h2>
                <p style={{ margin: 0, color: 'var(--color-text-muted)', maxWidth: '420px' }}>
                  Save books you plan to borrow later by clicking &ldquo;Add to wishlist&rdquo; on any book page.
                </p>
                <Button variant="accent" onClick={() => navigate('/search')}>
                  Browse books
                </Button>
              </div>
            </Card>
          ) : (
            <div className="wishlist-grid">
              {wishlistBooks.map((book) => {
                const badge = getBookBadgeProps(book);
                return (
                  <Card key={book.id} as="article" padding="sm">
                    <Card.Body style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <BookCover
                        title={book.title}
                        author={book.author}
                        category={book.category}
                        gradient={book.coverGradient}
                      />
                      <div>
                        <Badge variant={badge.variant} label={badge.label} />
                        <h2 style={{ margin: '10px 0 4px', fontSize: 'var(--text-lg)' }}>
                          {book.title}
                        </h2>
                        <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
                          {book.author}
                        </p>
                      </div>
                    </Card.Body>
                    <Card.Footer style={{ justifyContent: 'space-between' }}>
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Trash2 size={15} />}
                        onClick={() => handleRemoveWishlist(book)}
                      >
                        Remove
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        rightIcon={<ArrowRight size={15} />}
                        onClick={() => navigate(`/books/${book.id}`)}
                      >
                        View details
                      </Button>
                    </Card.Footer>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Renew Confirmation Dialog */}
      <Dialog
        open={Boolean(renewTarget)}
        onClose={() => !isProcessing && setRenewTarget(null)}
        title="Confirm Loan Renewal"
        description="Renewing extends your due date by 14 days (maximum 1 renewal per loan)."
        icon={<RefreshCw size={22} color="var(--color-primary)" />}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={isProcessing}
              onClick={() => setRenewTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="accent"
              loading={isProcessing}
              onClick={handleConfirmRenew}
            >
              {isProcessing ? 'Renewing...' : 'Confirm Renew'}
            </Button>
          </>
        }
      >
        {renewTarget && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <p style={{ margin: 0 }}>
              <strong>Book:</strong> {renewTarget.book.title}
            </p>
            <p style={{ margin: 0 }}>
              <strong>Current due date:</strong> {renewTarget.dueDate}
            </p>
            <p style={{ margin: 0 }}>
              <strong>New due date:</strong> {addDaysToISODate(renewTarget.dueDate, 14)}
            </p>
          </div>
        )}
      </Dialog>

      {/* Cancel Reservation Confirmation Dialog */}
      <Dialog
        open={Boolean(cancelTarget)}
        onClose={() => !isProcessing && setCancelTarget(null)}
        title="Cancel Reservation"
        description="Are you sure you want to remove your reservation for this book?"
        icon={<AlertTriangle size={22} color="var(--color-warning)" />}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={isProcessing}
              onClick={() => setCancelTarget(null)}
            >
              Keep Reservation
            </Button>
            <Button
              variant="accent"
              loading={isProcessing}
              onClick={handleConfirmCancel}
            >
              {isProcessing ? 'Cancelling...' : 'Confirm Cancel'}
            </Button>
          </>
        }
      >
        {cancelTarget && (
          <p style={{ margin: 0 }}>
            <strong>Book:</strong> {cancelTarget.book.title} (Reserved on{' '}
            {cancelTarget.reservedAt})
          </p>
        )}
      </Dialog>
    </div>
  );
}
