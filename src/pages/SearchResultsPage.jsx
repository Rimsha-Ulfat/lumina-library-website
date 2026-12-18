import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookX,
  ChevronDown,
  ChevronUp,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { Badge, Button, Card, Input } from '../components/ui';
import { BookCover } from '../components/catalog/BookCover';
import {
  CATEGORIES,
  LANGUAGES,
  filterAndSortBooks,
  getBookBadgeProps,
  saveRecentSearch,
} from '../utils/catalog';
import './SearchResultsPage.css';

const PAGE_SIZE = 9;

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'title-asc', label: 'Title A–Z' },
  { value: 'newest', label: 'Newest' },
  { value: 'most-available', label: 'Most available' },
];

const LANGUAGE_OPTIONS = [
  { value: 'all', label: 'All languages' },
  ...LANGUAGES.map((lang) => ({ value: lang, label: lang })),
];

export function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { books } = useLibrary();

  // Read filters from URL so back/forward navigation and shareable links work
  const query = searchParams.get('q') || '';
  const selectedCategories = searchParams.getAll('category');
  const availability = searchParams.get('availability') === 'available' ? 'available' : 'all';
  const language = searchParams.get('language') || 'all';
  const yearMin = searchParams.get('yearMin') || '';
  const yearMax = searchParams.get('yearMax') || '';
  const sort = searchParams.get('sort') || 'relevance';

  const [queryInput, setQueryInput] = useState(query);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [isLoading, setIsLoading] = useState(false);

  // Sync local input box when user navigates via browser Back/Forward or links
  useEffect(() => {
    setQueryInput(query);
  }, [query]);

  // Reset pagination and briefly display loading skeleton on filter/query changes
  const paramsKey = searchParams.toString();
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
    setIsLoading(true);
    const timer = window.setTimeout(() => {
      setIsLoading(false);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [paramsKey]);

  const filteredBooks = useMemo(
    () =>
      filterAndSortBooks(books, {
        query,
        categories: selectedCategories,
        availability,
        language,
        yearMin,
        yearMax,
        sort,
      }),
    [books, query, selectedCategories, availability, language, yearMin, yearMax, sort]
  );

  const visibleBooks = filteredBooks.slice(0, visibleCount);

  const updateParams = (mutator) => {
    const next = new URLSearchParams(searchParams);
    mutator(next);
    setSearchParams(next);
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const trimmed = queryInput.trim();
    if (trimmed && user?.id) {
      saveRecentSearch(user.id, trimmed);
    }
    updateParams((next) => {
      if (trimmed) next.set('q', trimmed);
      else next.delete('q');
    });
  };

  const toggleCategory = (category) => {
    updateParams((next) => {
      const current = next.getAll('category');
      next.delete('category');
      const updated = current.includes(category)
        ? current.filter((c) => c !== category)
        : [...current, category];
      updated.forEach((c) => next.append('category', c));
    });
  };

  const setParamValue = (key, value, defaultValue = '') => {
    updateParams((next) => {
      if (!value || value === defaultValue) next.delete(key);
      else next.set(key, value);
    });
  };

  const clearAllFilters = () => {
    setQueryInput('');
    setSearchParams(new URLSearchParams());
  };

  const activeChips = [];
  if (query.trim()) {
    activeChips.push({
      key: 'q',
      label: `Search: "${query.trim()}"`,
      onRemove: () => {
        setQueryInput('');
        setParamValue('q', '');
      },
    });
  }
  selectedCategories.forEach((cat) => {
    activeChips.push({
      key: `cat-${cat}`,
      label: `Category: ${cat}`,
      onRemove: () => toggleCategory(cat),
    });
  });
  if (availability === 'available') {
    activeChips.push({
      key: 'availability',
      label: 'Available only',
      onRemove: () => setParamValue('availability', 'all', 'all'),
    });
  }
  if (language !== 'all') {
    activeChips.push({
      key: 'language',
      label: `Language: ${language}`,
      onRemove: () => setParamValue('language', 'all', 'all'),
    });
  }
  if (yearMin) {
    activeChips.push({
      key: 'yearMin',
      label: `From year: ${yearMin}`,
      onRemove: () => setParamValue('yearMin', ''),
    });
  }
  if (yearMax) {
    activeChips.push({
      key: 'yearMax',
      label: `To year: ${yearMax}`,
      onRemove: () => setParamValue('yearMax', ''),
    });
  }

  const resultLabel = `${filteredBooks.length} ${
    filteredBooks.length === 1 ? 'book' : 'books'
  } found${query.trim() ? ` for '${query.trim()}'` : ''}`;

  return (
    <div className="search-page">
      <div className="search-header">
        <h1 className="search-header__title">Catalog Search</h1>
      </div>

      {/* Top Search Bar */}
      <div className="search-bar-card">
        <form
          className="search-bar-form"
          role="search"
          aria-label="Search library catalog"
          onSubmit={handleSearchSubmit}
        >
          <div className="search-bar-form__input">
            <Input
              id="search-results-query"
              label="Search by title, author, ISBN, or subject"
              type="search"
              placeholder="e.g., python, Cormen, 978-0-262-03384-8, History..."
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              leftIcon={<Search size={18} />}
            />
          </div>
          <Button type="submit" variant="accent" leftIcon={<Search size={18} />}>
            Search
          </Button>
        </form>
      </div>

      {/* Mobile Collapsible Filter Trigger */}
      <div className="filter-mobile-bar">
        <Button
          variant="secondary"
          aria-expanded={mobileFiltersOpen}
          aria-controls="search-filters-panel"
          leftIcon={<SlidersHorizontal size={18} />}
          rightIcon={
            mobileFiltersOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />
          }
          onClick={() => setMobileFiltersOpen((prev) => !prev)}
        >
          {mobileFiltersOpen ? 'Hide Filters' : 'Filters'}
          {activeChips.length > 0 ? ` (${activeChips.length})` : ''}
        </Button>

        {activeChips.length > 0 && (
          <Button variant="secondary" size="sm" onClick={clearAllFilters}>
            Clear all
          </Button>
        )}
      </div>

      <div className="search-layout">
        {/* Left Filter Panel */}
        <aside
          id="search-filters-panel"
          className={`filter-panel ${mobileFiltersOpen ? 'filter-panel--open' : ''}`.trim()}
          aria-label="Catalog filters"
        >
          <div className="filter-panel__header">
            <h2 className="filter-panel__title">Filters</h2>
            {activeChips.length > 0 && (
              <button
                type="button"
                className="filter-panel__clear-link"
                onClick={clearAllFilters}
              >
                Clear all
              </button>
            )}
          </div>

          {/* Category Checkboxes */}
          <fieldset className="filter-group">
            <legend className="filter-group__legend">Category</legend>
            {CATEGORIES.map((category) => {
              const checked = selectedCategories.includes(category);
              return (
                <label key={category} className="filter-option">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCategory(category)}
                  />
                  <span>{category}</span>
                </label>
              );
            })}
          </fieldset>

          {/* Availability Radio Group */}
          <fieldset className="filter-group">
            <legend className="filter-group__legend">Availability</legend>
            <label className="filter-option">
              <input
                type="radio"
                name="availability"
                value="all"
                checked={availability === 'all'}
                onChange={() => setParamValue('availability', 'all', 'all')}
              />
              <span>All books</span>
            </label>
            <label className="filter-option">
              <input
                type="radio"
                name="availability"
                value="available"
                checked={availability === 'available'}
                onChange={() => setParamValue('availability', 'available', 'all')}
              />
              <span>Available only</span>
            </label>
          </fieldset>

          {/* Language Filter */}
          <Input
            id="filter-language"
            label="Language"
            as="select"
            options={LANGUAGE_OPTIONS}
            value={language}
            onChange={(e) => setParamValue('language', e.target.value, 'all')}
          />

          {/* Year Range */}
          <fieldset className="filter-group">
            <legend className="filter-group__legend">Publication Year</legend>
            <div className="filter-year-grid">
              <Input
                id="filter-year-min"
                label="From"
                type="number"
                min="1900"
                max="2026"
                placeholder="1995"
                value={yearMin}
                onChange={(e) => setParamValue('yearMin', e.target.value)}
              />
              <Input
                id="filter-year-max"
                label="To"
                type="number"
                min="1900"
                max="2026"
                placeholder="2026"
                value={yearMax}
                onChange={(e) => setParamValue('yearMax', e.target.value)}
              />
            </div>
          </fieldset>
        </aside>

        {/* Results Column */}
        <section className="results-column" aria-label="Search results">
          <div className="results-toolbar">
            <p className="results-count" aria-live="polite">
              {resultLabel}
            </p>

            <div className="results-sort">
              <Input
                id="search-sort"
                label="Sort results"
                as="select"
                options={SORT_OPTIONS}
                value={sort}
                onChange={(e) => setParamValue('sort', e.target.value, 'relevance')}
              />
            </div>
          </div>

          {/* Active Filters Chips */}
          {activeChips.length > 0 && (
            <div className="active-filters" aria-label="Active filters">
              {activeChips.map((chip) => (
                <span key={chip.key} className="active-chip">
                  <span>{chip.label}</span>
                  <button
                    type="button"
                    className="active-chip__remove"
                    onClick={chip.onRemove}
                    aria-label={`Remove ${chip.label}`}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </span>
              ))}
              <Button variant="secondary" size="sm" onClick={clearAllFilters}>
                Clear all
              </Button>
            </div>
          )}

          {/* Loading Skeleton State */}
          {isLoading ? (
            <div
              className="results-grid"
              aria-busy="true"
              aria-label="Loading search results"
            >
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="skeleton-card">
                  <div className="skeleton-box" style={{ height: '164px' }} />
                  <div className="skeleton-box" style={{ height: '24px', width: '45%' }} />
                  <div className="skeleton-box" style={{ height: '22px', width: '85%' }} />
                  <div className="skeleton-box" style={{ height: '18px', width: '65%' }} />
                  <div className="skeleton-box" style={{ height: '44px', marginTop: '8px' }} />
                </div>
              ))}
            </div>
          ) : filteredBooks.length === 0 ? (
            /* Empty State */
            <div className="search-empty" role="status">
              <span className="search-empty__icon" aria-hidden="true">
                <BookX size={28} />
              </span>
              <h2 style={{ margin: 0 }}>No matching books</h2>
              <p style={{ margin: 0, color: 'var(--color-text-muted)', maxWidth: '420px' }}>
                No books found. Try a different keyword or clear some filters.
              </p>
              <Button variant="accent" onClick={clearAllFilters}>
                Clear all filters
              </Button>
            </div>
          ) : (
            <>
              <div className="results-grid">
                {visibleBooks.map((book) => {
                  const badge = getBookBadgeProps(book);
                  return (
                    <Card key={book.id} as="article" padding="sm" interactive>
                      <Card.Body className="result-card__body">
                        <Link
                          to={`/books/${book.id}`}
                          aria-label={`View details for ${book.title}`}
                          style={{ textDecoration: 'none' }}
                        >
                          <BookCover
                            title={book.title}
                            author={book.author}
                            category={book.category}
                            gradient={book.coverGradient}
                          />
                        </Link>

                        <div>
                          <Badge variant={badge.variant} label={badge.label} />
                          <Link
                            to={`/books/${book.id}`}
                            className="result-card__title-link"
                          >
                            <h2 className="result-card__title">{book.title}</h2>
                          </Link>
                          <p className="result-card__author">{book.author}</p>
                        </div>

                        <div className="result-card__meta">
                          <span>
                            {book.category} &middot; {book.language} &middot; {book.year}
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <MapPin size={14} aria-hidden="true" />
                            <span>
                              Shelf {book.shelfLocation} ({book.availableCopies}/{book.totalCopies} copies)
                            </span>
                          </span>
                        </div>
                      </Card.Body>

                      <Card.Footer className="result-card__footer">
                        <Link
                          to={`/books/${book.id}`}
                          className="result-card__details-btn"
                        >
                          <span>View details</span>
                          <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                      </Card.Footer>
                    </Card>
                  );
                })}
              </div>

              {filteredBooks.length > visibleCount && (
                <div className="results-load-more">
                  <p className="results-load-more__caption">
                    Showing {visibleBooks.length} of {filteredBooks.length} books
                  </p>
                  <Button
                    variant="primary"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  >
                    Load more ({filteredBooks.length - visibleBooks.length} remaining)
                  </Button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
