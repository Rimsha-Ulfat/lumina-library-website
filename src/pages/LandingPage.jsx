import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  Library,
  LogIn,
  Search,
  UserPlus,
} from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { Badge, Button, Card, Input } from '../components/ui';
import './LandingPage.css';

const HOW_IT_WORKS_STEPS = [
  {
    step: 'Step 1',
    title: 'Search',
    description:
      'Find textbooks and reference titles by keyword, author, or ISBN with live copy availability.',
    icon: Search,
  },
  {
    step: 'Step 2',
    title: 'Borrow',
    description:
      'Reserve or borrow up to 3 books at a time for a standard 14-day university loan period.',
    icon: BookOpen,
  },
  {
    step: 'Step 3',
    title: 'Return',
    description:
      'Track due dates, renew eligible books, and return on schedule to avoid the Rs. 10/day fine.',
    icon: CalendarCheck,
  },
];

function statusToBadgeVariant(status) {
  const normalized = String(status || '').toLowerCase();
  if (normalized === 'available') return 'available';
  if (normalized === 'reserved') return 'reserved';
  if (normalized === 'issued') return 'issued';
  return 'neutral';
}

export function LandingPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const { books } = useLibrary();
  const navigate = useNavigate();

  const newArrivals = books.slice(0, 4);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  return (
    <div className="landing">
      {/* Hero Section */}
      <section className="landing-hero" aria-labelledby="landing-hero-title">
        <div className="landing-hero__inner">
          <span className="landing-hero__eyebrow">
            <Library size={16} aria-hidden="true" />
            <span>University Academic Library Portal</span>
          </span>

          <h1 id="landing-hero-title" className="landing-hero__title">
            Lumina Library
          </h1>

          <p className="landing-hero__tagline">
            Search the campus catalog, reserve or borrow books in seconds, and stay on top of
            your due dates and fines.
          </p>

          <form
            className="landing-hero__search"
            role="search"
            aria-label="Search library catalog"
            onSubmit={handleSearchSubmit}
          >
            <div className="landing-hero__search-field">
              <Input
                id="landing-catalog-search"
                label="Search the catalog"
                type="search"
                placeholder="Enter a book title, author, or ISBN..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search size={18} />}
              />
            </div>
            <Button type="submit" variant="accent" leftIcon={<Search size={18} />}>
              Search Catalog
            </Button>
          </form>

          <div className="landing-hero__actions">
            <Button
              variant="primary"
              leftIcon={<LogIn size={18} />}
              onClick={() => navigate('/login')}
            >
              Login
            </Button>
            <Button
              variant="secondary"
              leftIcon={<UserPlus size={18} />}
              onClick={() => navigate('/register')}
            >
              Register
            </Button>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section aria-labelledby="how-it-works-title">
        <div className="landing-section__header">
          <div>
            <h2 id="how-it-works-title" className="landing-section__title">
              How it works
            </h2>
            <p className="landing-section__subtitle">
              Three simple steps from finding a book to returning it on time.
            </p>
          </div>
        </div>

        <div className="landing-steps">
          {HOW_IT_WORKS_STEPS.map(({ step, title, description, icon: Icon }) => (
            <Card key={title} as="article" padding="md">
              <Card.Body>
                <div className="landing-step__top">
                  <span className="landing-step__icon" aria-hidden="true">
                    <Icon size={24} />
                  </span>
                  <span className="landing-step__num">{step}</span>
                </div>
                <h3 className="landing-step__title">{title}</h3>
                <p className="landing-step__desc">{description}</p>
              </Card.Body>
            </Card>
          ))}
        </div>
      </section>

      {/* New Arrivals Strip */}
      <section aria-labelledby="new-arrivals-title">
        <div className="landing-section__header">
          <div>
            <h2 id="new-arrivals-title" className="landing-section__title">
              New arrivals
            </h2>
            <p className="landing-section__subtitle">
              Recent additions to the central university collection.
            </p>
          </div>
          <Link to="/search" className="landing-section__link">
            <span>View all books</span>
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>

        <div className="landing-arrivals">
          {newArrivals.map((book) => (
            <Card key={book.id} as="article" padding="sm" interactive>
              <Card.Body>
                <Badge variant={statusToBadgeVariant(book.status)} label={book.status} />
                <h3 className="arrival-card__title">{book.title}</h3>
                <p className="arrival-card__author">{book.author}</p>
                <div className="arrival-card__meta">
                  <span>Category: {book.category}</span>
                  <span>
                    Copies: {book.availableCopies} of {book.totalCopies} available
                  </span>
                </div>
              </Card.Body>
              <Card.Footer>
                <Link to={`/books/${book.id}`} className="arrival-card__link">
                  <span>Book details</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </Card.Footer>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
