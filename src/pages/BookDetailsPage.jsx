import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookCheck,
  BookOpen,
  BookX,
  ChevronRight,
  Clock,
  Heart,
  Info,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { addDaysISO, useLibrary } from '../context/LibraryContext';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, Dialog } from '../components/ui';
import { BookCover } from '../components/catalog/BookCover';
import { MAX_BORROWED_BOOKS, getBookBadgeProps } from '../utils/catalog';
import './BookDetailsPage.css';

export function BookDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    books,
    getBookById,
    getUserBookState,
    borrowBook,
    reserveBook,
    toggleWishlist,
  } = useLibrary();
  const { showToast } = useToast();

  const book = getBookById(id);

  const [pendingAction, setPendingAction] = useState(null); // 'borrow' | 'reserve' | null
  const [isConfirming, setIsConfirming] = useState(false);
  const [dialogError, setDialogError] = useState('');

  const userState = useMemo(
    () => getUserBookState(id, user?.id),
    [getUserBookState, id, user?.id]
  );

  const similarBooks = useMemo(() => {
    if (!book) return [];
    return books
      .filter((b) => b.category === book.category && String(b.id) !== String(book.id))
      .slice(0, 4);
  }, [books, book]);

  const homePath = user?.role === 'librarian' ? '/librarian' : '/home';
  const expectedDueDate = useMemo(() => addDaysISO(new Date(), 14), []);

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/search');
    }
  };

  const handleOpenConfirm = (action) => {
    setDialogError('');
    setPendingAction(action);
  };

  const handleCloseDialog = () => {
    if (isConfirming) return;
    setPendingAction(null);
    setDialogError('');
  };

  const handleConfirmAction = async () => {
    if (!book || !user || !pendingAction) return;
    setDialogError('');
    setIsConfirming(true);

    try {
      const result =
        pendingAction === 'borrow'
          ? await borrowBook({ bookId: book.id, userId: user.id })
          : await reserveBook({ bookId: book.id, userId: user.id });

      if (!result.ok) {
        setDialogError(result.error);
        return;
      }

      setPendingAction(null);
      showToast({
        variant: 'success',
        title: pendingAction === 'borrow' ? 'Book borrowed' : 'Book reserved',
        message:
          pendingAction === 'borrow'
            ? `"${book.title}" is due on ${result.receipt.dueDate}.`
            : `Reservation confirmed for "${book.title}".`,
      });

      navigate('/confirm', { state: { receipt: result.receipt } });
    } finally {
      setIsConfirming(false);
    }
  };

  const handleWishlistClick = () => {
    if (!book || !user) return;
    const { added } = toggleWishlist({ bookId: book.id, userId: user.id });
    showToast({
      variant: 'info',
      title: added ? 'Added to wishlist' : 'Removed from wishlist',
      message: added
        ? `"${book.title}" was saved to your wishlist.`
        : `"${book.title}" was removed from your wishlist.`,
    });
  };

  if (!book) {
    return (
      <Card padding="lg">
        <div className="book-not-found" role="status">
          <span className="book-not-found__icon" aria-hidden="true">
            <BookX size={30} />
          </span>
          <h1 style={{ margin: 0 }}>Book not found</h1>
          <p style={{ margin: 0, color: 'var(--color-text-muted)', maxWidth: '440px' }}>
            We could not find a book matching ID &ldquo;{id}&rdquo;. It may have been moved or the link may be incorrect.
          </p>
          <Button
            variant="accent"
            leftIcon={<ArrowLeft size={18} />}
            onClick={() => navigate('/search')}
          >
            Back to Search
          </Button>
        </div>
      </Card>
    );
  }

  const badge = getBookBadgeProps(book);
  const isLibrarian = user?.role === 'librarian';
  const hasCopies = book.availableCopies > 0;
  const reachedLimit = userState.activeBorrowedCount >= MAX_BORROWED_BOOKS;
  const alreadyHeld = userState.isBorrowedByUser || userState.isReservedByUser;

  return (
    <div className="book-details">
      {/* Breadcrumbs + Back Button */}
      <div className="details-topbar">
        <nav aria-label="Breadcrumb">
          <ol className="breadcrumbs">
            <li>
              <Link to={homePath} className="breadcrumbs__link">
                Home
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight size={16} />
            </li>
            <li>
              <Link to="/search" className="breadcrumbs__link">
                Search results
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight size={16} />
            </li>
            <li className="breadcrumbs__current" aria-current="page">
              {book.title}
            </li>
          </ol>
        </nav>

        <Button
          variant="secondary"
          size="sm"
          leftIcon={<ArrowLeft size={16} />}
          onClick={handleBack}
        >
          Back
        </Button>
      </div>

      {/* Book Details Card */}
      <Card padding="lg">
        <div className="details-grid">
          <BookCover
            size="lg"
            title={book.title}
            author={book.author}
            category={book.category}
            gradient={book.coverGradient}
          />

          <div className="details-info">
            <header>
              <h1 className="details-header__title">{book.title}</h1>
              <p className="details-header__author">by {book.author}</p>
            </header>

            <p className="details-description">{book.description}</p>

            {/* Bibliographic Metadata */}
            <dl className="details-meta-grid" style={{ margin: 0 }}>
              <div className="details-meta-item">
                <dt className="details-meta-item__label">Category</dt>
                <dd className="details-meta-item__value" style={{ margin: 0 }}>
                  {book.category}
                </dd>
              </div>
              <div className="details-meta-item">
                <dt className="details-meta-item__label">Language</dt>
                <dd className="details-meta-item__value" style={{ margin: 0 }}>
                  {book.language}
                </dd>
              </div>
              <div className="details-meta-item">
                <dt className="details-meta-item__label">Year</dt>
                <dd className="details-meta-item__value" style={{ margin: 0 }}>
                  {book.year}
                </dd>
              </div>
              <div className="details-meta-item">
                <dt className="details-meta-item__label">ISBN</dt>
                <dd className="details-meta-item__value" style={{ margin: 0 }}>
                  {book.isbn}
                </dd>
              </div>
              <div className="details-meta-item">
                <dt className="details-meta-item__label">Shelf location</dt>
                <dd className="details-meta-item__value" style={{ margin: 0 }}>
                  {book.shelfLocation}
                </dd>
              </div>
            </dl>

            {/* Availability & Borrowing Rules */}
            <div className="details-panels">
              <section className="details-panel-box" aria-label="Availability">
                <h2 className="details-panel-box__title">
                  <BookOpen size={18} aria-hidden="true" />
                  <span>Availability</span>
                </h2>
                <div>
                  <Badge variant={badge.variant} label={badge.label} />
                </div>
                <p className="details-copies">
                  {book.availableCopies} of {book.totalCopies} copies available
                </p>
              </section>

              <section className="details-panel-box" aria-label="Borrowing rules">
                <h2 className="details-panel-box__title">
                  <Info size={18} aria-hidden="true" />
                  <span>Borrowing Rules</span>
                </h2>
                <ul className="details-rules-list">
                  <li>14-day standard loan period</li>
                  <li>Maximum 3 borrowed books per student</li>
                  <li>Overdue fine: Rs. 10 per day</li>
                </ul>
              </section>
            </div>

            {/* Role / Rule Messages & Action Buttons (One primary action at a time) */}
            {isLibrarian ? (
              <div className="details-notice details-notice--info" role="status">
                <Info size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>
                  Signed in as librarian. Student borrowing and reserving actions are disabled for staff accounts.
                </span>
              </div>
            ) : userState.isBorrowedByUser ? (
              <>
                <div className="details-notice details-notice--info" role="status">
                  <BookCheck size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <div style={{ marginBottom: '4px' }}>
                      <Badge variant="issued" label="Borrowed by you" />
                    </div>
                    <span>
                      You currently have this book borrowed (Due date:{' '}
                      <strong>{userState.activeLoan?.dueDate}</strong>). You cannot borrow a duplicate copy.
                    </span>
                  </div>
                </div>
                <div className="details-actions">
                  <Button variant="secondary" disabled>
                    Already borrowed
                  </Button>
                  <Button variant="primary" onClick={() => navigate('/my-books')}>
                    Go to My Books
                  </Button>
                </div>
              </>
            ) : userState.isReservedByUser ? (
              <>
                <div className="details-notice details-notice--warning" role="status">
                  <Clock size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <div style={{ marginBottom: '4px' }}>
                      <Badge variant="reserved" label="Reserved by you" />
                    </div>
                    <span>
                      You already reserved this book on{' '}
                      <strong>{userState.activeReservation?.reservedAt}</strong>. We will notify you when a copy is returned.
                    </span>
                  </div>
                </div>
                <div className="details-actions">
                  <Button variant="secondary" disabled>
                    Already reserved
                  </Button>
                  <Button variant="primary" onClick={() => navigate('/my-books')}>
                    Go to My Books
                  </Button>
                </div>
              </>
            ) : hasCopies ? (
              <>
                {reachedLimit && (
                  <div className="details-notice details-notice--error" role="alert">
                    <ShieldAlert size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>
                      You already have {MAX_BORROWED_BOOKS} active loans ({MAX_BORROWED_BOOKS} of{' '}
                      {MAX_BORROWED_BOOKS} limit). Return a borrowed book in{' '}
                      <Link to="/my-books">My Books</Link> before borrowing another.
                    </span>
                  </div>
                )}
                <div className="details-actions">
                  <Button
                    variant="accent"
                    size="lg"
                    disabled={reachedLimit}
                    leftIcon={<BookOpen size={18} />}
                    onClick={() => handleOpenConfirm('borrow')}
                  >
                    Borrow this book
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    leftIcon={<Heart size={18} />}
                    onClick={handleWishlistClick}
                  >
                    {userState.isWishlisted ? 'Saved in wishlist' : 'Add to wishlist'}
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="details-notice details-notice--warning" role="status">
                  <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>
                    All copies are currently issued. You can reserve this book to be queued for the next available copy.
                  </span>
                </div>
                <div className="details-actions">
                  <Button variant="secondary" size="lg" disabled>
                    Borrow unavailable
                  </Button>
                  <Button
                    variant="accent"
                    size="lg"
                    leftIcon={<Clock size={18} />}
                    onClick={() => handleOpenConfirm('reserve')}
                  >
                    Reserve this book
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    leftIcon={<Heart size={18} />}
                    onClick={handleWishlistClick}
                  >
                    {userState.isWishlisted ? 'Saved in wishlist' : 'Add to wishlist'}
                  </Button>
                </div>
              </>
            )}

            {!isLibrarian && !alreadyHeld && (
              <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
                Your active loans: <strong>{userState.activeBorrowedCount} of {MAX_BORROWED_BOOKS}</strong>
              </p>
            )}
          </div>
        </div>
      </Card>

      {/* Similar Books Row (4 from same category) */}
      {similarBooks.length > 0 && (
        <section aria-labelledby="similar-books-title">
          <div className="similar-section__header">
            <h2 id="similar-books-title" style={{ margin: 0 }}>
              Similar books in {book.category}
            </h2>
            <Link
              to={`/search?category=${encodeURIComponent(book.category)}`}
              className="similar-card__link"
            >
              <span>See all in {book.category}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <div className="similar-grid">
            {similarBooks.map((item) => {
              const itemBadge = getBookBadgeProps(item);
              return (
                <Card key={item.id} as="article" padding="sm" interactive>
                  <Card.Body style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <BookCover
                      title={item.title}
                      author={item.author}
                      category={item.category}
                      gradient={item.coverGradient}
                    />
                    <div>
                      <Badge variant={itemBadge.variant} label={itemBadge.label} />
                      <h3 style={{ margin: '10px 0 4px', fontSize: 'var(--text-lg)' }}>
                        {item.title}
                      </h3>
                      <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
                        {item.author}
                      </p>
                    </div>
                  </Card.Body>
                  <Card.Footer>
                    <Link to={`/books/${item.id}`} className="similar-card__link">
                      <span>View details</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </Card.Footer>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {/* Confirmation Dialog (Error Prevention) */}
      <Dialog
        open={Boolean(pendingAction)}
        onClose={handleCloseDialog}
        title={
          pendingAction === 'borrow'
            ? 'Confirm Book Borrow'
            : 'Confirm Book Reservation'
        }
        description={
          pendingAction === 'borrow'
            ? 'Review the loan details below before confirming your 14-day borrow.'
            : 'Review your reservation details before confirming.'
        }
        icon={
          pendingAction === 'borrow' ? (
            <BookOpen size={22} color="var(--color-primary)" />
          ) : (
            <Clock size={22} color="var(--color-warning)" />
          )
        }
        footer={
          <>
            <Button
              variant="secondary"
              disabled={isConfirming}
              onClick={handleCloseDialog}
            >
              Cancel
            </Button>
            <Button
              variant="accent"
              loading={isConfirming}
              onClick={handleConfirmAction}
            >
              {isConfirming
                ? pendingAction === 'borrow'
                  ? 'Confirming borrow...'
                  : 'Confirming reservation...'
                : pendingAction === 'borrow'
                ? 'Confirm Borrow'
                : 'Confirm Reserve'}
            </Button>
          </>
        }
      >
        {dialogError && (
          <div className="details-notice details-notice--error" role="alert" style={{ marginBottom: '16px' }}>
            <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{dialogError}</span>
          </div>
        )}

        <div className="confirm-summary">
          <div className="confirm-summary__row">
            <span className="confirm-summary__label">Book title</span>
            <span className="confirm-summary__value">{book.title}</span>
          </div>
          <div className="confirm-summary__row">
            <span className="confirm-summary__label">Action</span>
            <span className="confirm-summary__value">
              {pendingAction === 'borrow' ? 'Borrow (14-day loan)' : 'Reserve next available copy'}
            </span>
          </div>
          <div className="confirm-summary__row">
            <span className="confirm-summary__label">Shelf location</span>
            <span className="confirm-summary__value">{book.shelfLocation}</span>
          </div>
          {pendingAction === 'borrow' ? (
            <>
              <div className="confirm-summary__row">
                <span className="confirm-summary__label">Due date</span>
                <span className="confirm-summary__value">{expectedDueDate}</span>
              </div>
              <div className="confirm-summary__row">
                <span className="confirm-summary__label">Overdue fine</span>
                <span className="confirm-summary__value">Rs. 10 per overdue day</span>
              </div>
            </>
          ) : (
            <div className="confirm-summary__row">
              <span className="confirm-summary__label">Reservation status</span>
              <span className="confirm-summary__value">Queued for next return</span>
            </div>
          )}
        </div>
      </Dialog>
    </div>
  );
}
