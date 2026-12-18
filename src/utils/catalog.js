export const CATEGORIES = [
  'Computer Science',
  'Engineering',
  'Mathematics',
  'Business',
  'Literature',
  'Science',
  'History',
  'Self-Development',
];

export const LANGUAGES = ['English', 'Urdu'];

export const MAX_BORROWED_BOOKS = 3;
export const FINE_PER_DAY = 10;

export function parseDateOnly(dateStr) {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function calculateOverdueDays(dueDateStr, returnedAtStr = null, now = new Date()) {
  const due = parseDateOnly(dueDateStr);
  if (!due) return 0;

  const compareTarget = returnedAtStr
    ? parseDateOnly(returnedAtStr)
    : new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (!compareTarget) return 0;
  const diff = Math.round((compareTarget.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
}

export function calculateFineAmount(daysOverdue, finePerDay = FINE_PER_DAY) {
  return Math.max(0, daysOverdue) * (finePerDay || FINE_PER_DAY);
}

export function getBookBadgeProps(book) {
  const status = String(book?.status || '').toLowerCase();
  if (status === 'available' && (book?.availableCopies ?? 0) > 0) {
    return { variant: 'available', label: 'Available' };
  }
  if (status === 'reserved') {
    return { variant: 'reserved', label: 'Reserved' };
  }
  if (status === 'issued' || (book?.availableCopies ?? 0) === 0) {
    return { variant: 'issued', label: 'Issued' };
  }
  return { variant: 'neutral', label: book?.status || 'Unknown' };
}

function computeRelevanceScore(book, lowerQuery) {
  if (!lowerQuery) return 0;
  const title = book.title.toLowerCase();
  const author = book.author.toLowerCase();
  const category = book.category.toLowerCase();
  const isbn = book.isbn.toLowerCase();

  let score = 0;
  if (title === lowerQuery) score += 100;
  else if (title.startsWith(lowerQuery)) score += 60;
  else if (title.includes(lowerQuery)) score += 40;

  if (author.includes(lowerQuery)) score += 25;
  if (category.includes(lowerQuery)) score += 20;
  if (isbn.includes(lowerQuery)) score += 30;
  return score;
}

export function filterAndSortBooks(
  books,
  {
    query = '',
    categories = [],
    availability = 'all',
    language = 'all',
    yearMin = '',
    yearMax = '',
    sort = 'relevance',
  } = {}
) {
  const lowerQuery = query.trim().toLowerCase();
  const minYearNum = yearMin !== '' ? Number(yearMin) : null;
  const maxYearNum = yearMax !== '' ? Number(yearMax) : null;

  const filtered = books.filter((book) => {
    if (lowerQuery) {
      const matchesQuery =
        book.title.toLowerCase().includes(lowerQuery) ||
        book.author.toLowerCase().includes(lowerQuery) ||
        book.isbn.toLowerCase().includes(lowerQuery) ||
        book.category.toLowerCase().includes(lowerQuery);
      if (!matchesQuery) return false;
    }

    if (categories.length > 0 && !categories.includes(book.category)) {
      return false;
    }

    if (availability === 'available' && book.availableCopies <= 0) {
      return false;
    }

    if (language !== 'all' && book.language !== language) {
      return false;
    }

    if (minYearNum !== null && !Number.isNaN(minYearNum) && book.year < minYearNum) {
      return false;
    }

    if (maxYearNum !== null && !Number.isNaN(maxYearNum) && book.year > maxYearNum) {
      return false;
    }

    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (sort) {
      case 'title-asc':
        return a.title.localeCompare(b.title);
      case 'newest':
        return b.year - a.year || a.title.localeCompare(b.title);
      case 'most-available':
        return b.availableCopies - a.availableCopies || a.title.localeCompare(b.title);
      case 'relevance':
      default: {
        if (lowerQuery) {
          const scoreDiff =
            computeRelevanceScore(b, lowerQuery) - computeRelevanceScore(a, lowerQuery);
          if (scoreDiff !== 0) return scoreDiff;
        }
        return Number(a.id) - Number(b.id);
      }
    }
  });

  return sorted;
}

export function getUserLoanSummary(loans, books, userId, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const bookMap = new Map(books.map((b) => [b.id, b]));

  const activeBorrowed = loans
    .filter(
      (loan) =>
        loan.userId === userId &&
        loan.status === 'Issued' &&
        !loan.returnedAt
    )
    .map((loan) => {
      const due = parseDateOnly(loan.dueDate);
      const diffDays = due
        ? Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
        : null;
      return {
        ...loan,
        book: bookMap.get(loan.bookId) || null,
        daysUntilDue: diffDays,
      };
    })
    .filter((loan) => loan.book !== null);

  const overdueLoans = activeBorrowed.filter(
    (loan) => loan.daysUntilDue !== null && loan.daysUntilDue < 0
  );

  const dueSoonLoans = activeBorrowed.filter(
    (loan) =>
      loan.daysUntilDue !== null &&
      loan.daysUntilDue >= 0 &&
      loan.daysUntilDue <= 3
  );

  return {
    activeBorrowed,
    overdueLoans,
    dueSoonLoans,
  };
}

function getRecentKey(userId) {
  return `lumina_recent_searches_${userId || 'guest'}`;
}

export function getRecentSearches(userId) {
  try {
    const raw = localStorage.getItem(getRecentKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
  } catch {
    return [];
  }
}

export function saveRecentSearch(userId, term) {
  const cleaned = term.trim();
  if (!cleaned) return getRecentSearches(userId);

  const existing = getRecentSearches(userId);
  const filtered = existing.filter(
    (item) => item.toLowerCase() !== cleaned.toLowerCase()
  );
  const next = [cleaned, ...filtered].slice(0, 5);

  try {
    localStorage.setItem(getRecentKey(userId), JSON.stringify(next));
  } catch {
    // Ignore storage quota errors cleanly
  }
  return next;
}

export function clearRecentSearches(userId) {
  try {
    localStorage.removeItem(getRecentKey(userId));
  } catch {
    // Ignore storage errors
  }
  return [];
}
