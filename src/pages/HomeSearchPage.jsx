import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  Clock,
  FolderOpen,
  History,
  Search,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, Input } from '../components/ui';
import { BookCover } from '../components/catalog/BookCover';
import {
  CATEGORIES,
  MAX_BORROWED_BOOKS,
  clearRecentSearches,
  getBookBadgeProps,
  getRecentSearches,
  getUserLoanSummary,
  saveRecentSearch,
} from '../utils/catalog';
import './HomeSearchPage.css';

function formatDueBadgeLabel(daysUntilDue) {
  if (daysUntilDue === 0) return 'Due today';
  if (daysUntilDue === 1) return 'Due in 1 day';
  return `Due in ${daysUntilDue} days`;
}

export function HomeSearchPage() {
  const { user } = useAuth();
  const { books, loans } = useLibrary();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState(() =>
    getRecentSearches(user?.id)
  );

  const { activeBorrowed, overdueLoans, dueSoonLoans } = useMemo(
    () => getUserLoanSummary(loans, books, user?.id),
    [loans, books, user?.id]
  );

  const borrowedCount = activeBorrowed.length;
  const overdueCount = overdueLoans.length;
  const progressPercent = Math.min(
    100,
    Math.round((borrowedCount / MAX_BORROWED_BOOKS) * 100)
  );

  const newArrivals = useMemo(
    () =>
      [...books]
        .sort((a, b) => b.year - a.year || Number(a.id) - Number(b.id))
        .slice(0, 6),
    [books]
  );

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      setRecentSearches(saveRecentSearch(user?.id, trimmed));
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/search');
    }
  };

  const handleRecentClick = (term) => {
    setRecentSearches(saveRecentSearch(user?.id, term));
    navigate(`/search?q=${encodeURIComponent(term)}`);
  };

  const handleClearRecent = () => {
    setRecentSearches(clearRecentSearches(user?.id));
    showToast({
      variant: 'info',
      title: 'Recent searches cleared',
      message: 'Your search history has been removed from this browser.',
    });
  };

  return (
    <div className="home-page">
      {/* Greeting & Search Section */}
      <section className="home-welcome" aria-labelledby="home-greeting">
        <div className="home-welcome__top">
          <div>
            <h1 id="home-greeting" className="home-welcome__title">
              Welcome back, {user?.name}
            </h1>
            <p className="home-welcome__meta">
              ID: {user?.universityId} &middot; {user?.department || 'Student Member'}
            </p>
          </div>
          <Badge variant="info" label="Student Portal" />
        </div>

        <form
          className="home-search-form"
          role="search"
          aria-label="Search library catalog"
          onSubmit={handleSearchSubmit}
        >
          <div className="home-search-form__input">
            <Input
              id="home-catalog-search"
              label="Search by title, author, ISBN, or subject"
              type="search"
              placeholder="Try 'python', 'Clean Code', 'Iqbal', or '978-0-262-03384-8'..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search size={18} />}
            />
          </div>
          <Button type="submit" variant="accent" size="lg" leftIcon={<Search size={18} />}>
            Search
          </Button>
        </form>

        {recentSearches.length > 0 && (
          <div className="recent-searches" aria-label="Recent searches">
            <span className="recent-searches__label">
              <History size={15} aria-hidden="true" />
              <span>Recent:</span>
            </span>
            {recentSearches.map((term) => (
              <button
                key={term}
                type="button"
                className="recent-chip"
                onClick={() => handleRecentClick(term)}
              >
                {term}
              </button>
            ))}
            <button
              type="button"
              className="recent-clear-btn"
              onClick={handleClearRecent}
              aria-label="Clear recent searches"
            >
              <Trash2 size={14} aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
        )}
      </section>

      {/* Status Summary & Due Soon */}
      <section className="home-overview-grid" aria-label="Borrowing overview">
        <Card padding="md">
          <Card.Header
            title="Borrowing Status"
            subtitle="Maximum 3 active loans per student"
          />
          <Card.Body>
            <div className="summary-metric">
              <p className="summary-metric__count">
                {borrowedCount} of {MAX_BORROWED_BOOKS} books borrowed
              </p>

              <div
                className="progress-track"
                role="progressbar"
                aria-label="Books borrowed out of 3 maximum"
                aria-valuenow={borrowedCount}
                aria-valuemin={0}
                aria-valuemax={MAX_BORROWED_BOOKS}
              >
                <div
                  className={`progress-fill ${
                    borrowedCount >= MAX_BORROWED_BOOKS ? 'progress-fill--full' : ''
                  }`.trim()}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div className="summary-overdue">
                <span className="summary-overdue__label">Overdue books</span>
                <Badge
                  variant={overdueCount > 0 ? 'overdue' : 'available'}
                  label={`${overdueCount} overdue ${overdueCount === 1 ? 'book' : 'books'}`}
                />
              </div>
            </div>
          </Card.Body>
          <Card.Footer>
            <Link to="/my-books" className="home-book-card__link">
              <span>View My Books</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </Card.Footer>
        </Card>

        <Card padding="md">
          <Card.Header
            title="Due soon"
            subtitle="Borrowed books due within the next 3 days"
            action={
              <Badge
                variant={dueSoonLoans.length > 0 ? 'warning' : 'neutral'}
                icon={Clock}
                label={`${dueSoonLoans.length} due soon`}
              />
            }
          />
          <Card.Body>
            {dueSoonLoans.length > 0 ? (
              <div className="due-soon-list">
                {dueSoonLoans.map((loan) => (
                  <article key={loan.id} className="due-soon-item">
                    <BookCover
                      size="sm"
                      title={loan.book.title}
                      category={loan.book.category}
                      gradient={loan.book.coverGradient}
                    />
                    <div className="due-soon-item__info">
                      <Badge
                        variant="warning"
                        icon={Clock}
                        label={formatDueBadgeLabel(loan.daysUntilDue)}
                      />
                      <h3 className="due-soon-item__title">{loan.book.title}</h3>
                      <p className="due-soon-item__author">{loan.book.author}</p>
                      <p className="due-soon-item__date">
                        Due date: <strong>{loan.dueDate}</strong>
                      </p>
                      <Link
                        to={`/books/${loan.book.id}`}
                        className="home-book-card__link"
                      >
                        <span>View details</span>
                        <ArrowRight size={16} aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="due-soon-empty">
                <CalendarCheck size={24} color="var(--color-success)" aria-hidden="true" />
                <p style={{ margin: 0, fontWeight: 600, color: 'var(--color-text)' }}>
                  No books due in the next 3 days.
                </p>
                <p style={{ margin: 0, fontSize: 'var(--text-sm)' }}>
                  You are all caught up. Explore the catalog below to borrow your next book.
                </p>
              </div>
            )}
          </Card.Body>
        </Card>
      </section>

      {/* Browse by Category */}
      <section aria-labelledby="home-categories-title">
        <div className="home-section__header">
          <div>
            <h2 id="home-categories-title" className="home-section__title">
              Browse by category
            </h2>
            <p className="home-section__subtitle">
              Jump directly to filtered subjects across the university collection.
            </p>
          </div>
        </div>

        <div className="category-chips">
          {CATEGORIES.map((category) => (
            <Link
              key={category}
              to={`/search?category=${encodeURIComponent(category)}`}
              className="category-chip"
            >
              <FolderOpen size={16} aria-hidden="true" />
              <span>{category}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* New Arrivals Row (6 Book Cards) */}
      <section aria-labelledby="home-arrivals-title">
        <div className="home-section__header">
          <div>
            <h2 id="home-arrivals-title" className="home-section__title">
              New arrivals
            </h2>
            <p className="home-section__subtitle">
              Latest additions across Computer Science, Mathematics, Business, and Science.
            </p>
          </div>
          <Link to="/search?sort=newest" className="home-section__action">
            <BookOpen size={18} aria-hidden="true" />
            <span>Browse all {books.length} books</span>
          </Link>
        </div>

        <div className="home-arrivals-grid">
          {newArrivals.map((book) => {
            const badge = getBookBadgeProps(book);
            return (
              <Card key={book.id} as="article" padding="sm" interactive>
                <Card.Body className="home-book-card__body">
                  <BookCover
                    title={book.title}
                    author={book.author}
                    category={book.category}
                    gradient={book.coverGradient}
                  />
                  <div>
                    <Badge variant={badge.variant} label={badge.label} />
                    <h3 className="home-book-card__title" style={{ marginTop: '10px' }}>
                      {book.title}
                    </h3>
                    <p className="home-book-card__author">{book.author}</p>
                  </div>
                </Card.Body>
                <Card.Footer>
                  <Link to={`/books/${book.id}`} className="home-book-card__link">
                    <span>View details</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </Card.Footer>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
