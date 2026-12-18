import { createContext, useCallback, useContext, useState } from 'react';
import seededBooks from '../data/books.json';
import seededLoans from '../data/loans.json';
import {
  MAX_BORROWED_BOOKS,
  calculateFineAmount,
  calculateOverdueDays,
  parseDateOnly,
} from '../utils/catalog';

const BOOKS_STORAGE_KEY = 'lumina_books';
const LOANS_STORAGE_KEY = 'lumina_loans';
const LOANS_SEED_VERSION_KEY = 'lumina_loans_seed_v2';
const WISHLIST_STORAGE_KEY = 'lumina_wishlist';
const LAST_CONFIRMATION_KEY = 'lumina_last_confirmation';

const OLD_SEEDED_LOAN_IDS = new Set(['loan-101', 'loan-102', 'loan-103']);

const CATEGORY_GRADIENTS = {
  'Computer Science': 'linear-gradient(135deg, #1E3A5F 0%, #2563EB 100%)',
  Engineering: 'linear-gradient(135deg, #9A3412 0%, #EA580C 100%)',
  Mathematics: 'linear-gradient(135deg, #312E81 0%, #6366F1 100%)',
  Business: 'linear-gradient(135deg, #065F46 0%, #10B981 100%)',
  Literature: 'linear-gradient(135deg, #7C2D12 0%, #D97706 100%)',
  Science: 'linear-gradient(135deg, #0E7490 0%, #22D3EE 100%)',
  History: 'linear-gradient(135deg, #78350F 0%, #D97706 100%)',
  'Self-Development': 'linear-gradient(135deg, #15803D 0%, #0D9488 100%)',
};

function normalizeIsbn(isbn) {
  return String(isbn || '').replace(/[\s-]/g, '').toLowerCase();
}

const LibraryContext = createContext(null);

function formatLocalDateISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(date, days) {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  return formatLocalDateISO(copy);
}

export function addDaysToISODate(isoStr, days) {
  const base = parseDateOnly(isoStr) || new Date();
  return addDaysISO(base, days);
}

function loadBooks() {
  try {
    const raw = localStorage.getItem(BOOKS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(BOOKS_STORAGE_KEY, JSON.stringify(seededBooks));
      return seededBooks;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(BOOKS_STORAGE_KEY, JSON.stringify(seededBooks));
      return seededBooks;
    }
    const existingMap = new Map(parsed.map((b) => [b.id, b]));
    let changed = false;
    const merged = seededBooks.map((seedBook) => {
      const stored = existingMap.get(seedBook.id);
      if (!stored || !stored.coverGradient) {
        changed = true;
        return seedBook;
      }
      return stored;
    });
    const seededIds = new Set(seededBooks.map((b) => b.id));
    for (const stored of parsed) {
      if (!seededIds.has(stored.id)) {
        merged.push(stored);
      }
    }
    if (changed) {
      localStorage.setItem(BOOKS_STORAGE_KEY, JSON.stringify(merged));
    }
    return merged;
  } catch {
    return seededBooks;
  }
}

function loadLoans() {
  try {
    const raw = localStorage.getItem(LOANS_STORAGE_KEY);
    const seedVersionApplied = localStorage.getItem(LOANS_SEED_VERSION_KEY);

    if (!raw) {
      localStorage.setItem(LOANS_STORAGE_KEY, JSON.stringify(seededLoans));
      localStorage.setItem(LOANS_SEED_VERSION_KEY, '1');
      return seededLoans;
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      localStorage.setItem(LOANS_STORAGE_KEY, JSON.stringify(seededLoans));
      localStorage.setItem(LOANS_SEED_VERSION_KEY, '1');
      return seededLoans;
    }

    // One-time merge: upgrade old seed loans to v2 while preserving any loans/reservations created in-app
    if (!seedVersionApplied) {
      const seededIds = new Set(seededLoans.map((l) => l.id));
      const userCreatedLoans = parsed.filter(
        (l) => !OLD_SEEDED_LOAN_IDS.has(l.id) && !seededIds.has(l.id)
      );
      const merged = [...userCreatedLoans, ...seededLoans];
      localStorage.setItem(LOANS_STORAGE_KEY, JSON.stringify(merged));
      localStorage.setItem(LOANS_SEED_VERSION_KEY, '1');
      return merged;
    }

    return parsed;
  } catch {
    return seededLoans;
  }
}

function loadWishlists() {
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getLastConfirmation() {
  try {
    const raw = sessionStorage.getItem(LAST_CONFIRMATION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function LibraryProvider({ children }) {
  const [books, setBooks] = useState(loadBooks);
  const [loans, setLoans] = useState(loadLoans);
  const [wishlists, setWishlists] = useState(loadWishlists);

  const getBookById = useCallback(
    (id) => books.find((b) => String(b.id) === String(id)) || null,
    [books]
  );

  const getUserWishlistIds = useCallback(
    (userId) => (userId ? wishlists[userId] || [] : []),
    [wishlists]
  );

  const getUserBookState = useCallback(
    (bookId, userId) => {
      if (!userId) {
        return {
          activeBorrowedCount: 0,
          activeLoan: null,
          activeReservation: null,
          isBorrowedByUser: false,
          isReservedByUser: false,
          isWishlisted: false,
        };
      }

      const userActiveLoans = loans.filter(
        (l) => l.userId === userId && !l.returnedAt
      );
      const activeBorrowedCount = userActiveLoans.filter(
        (l) => l.status === 'Issued'
      ).length;

      const activeLoan =
        userActiveLoans.find(
          (l) => String(l.bookId) === String(bookId) && l.status === 'Issued'
        ) || null;

      const activeReservation =
        userActiveLoans.find(
          (l) => String(l.bookId) === String(bookId) && l.status === 'Reserved'
        ) || null;

      const userWishlist = wishlists[userId] || [];
      const isWishlisted = userWishlist.includes(String(bookId));

      return {
        activeBorrowedCount,
        activeLoan,
        activeReservation,
        isBorrowedByUser: Boolean(activeLoan),
        isReservedByUser: Boolean(activeReservation),
        isWishlisted,
      };
    },
    [loans, wishlists]
  );

  const hasWaitingReservation = useCallback(
    (bookId, excludeUserId = null) =>
      loans.some(
        (l) =>
          String(l.bookId) === String(bookId) &&
          l.status === 'Reserved' &&
          !l.returnedAt &&
          (!excludeUserId || l.userId !== excludeUserId)
      ),
    [loans]
  );

  const borrowBook = useCallback(
    async ({ bookId, userId }) => {
      await new Promise((resolve) => window.setTimeout(resolve, 450));

      if (!userId) {
        return { ok: false, error: 'You must be logged in to borrow a book.' };
      }

      const targetBook = books.find((b) => String(b.id) === String(bookId));
      if (!targetBook) {
        return { ok: false, error: 'Book could not be found in the catalog.' };
      }

      if (targetBook.availableCopies <= 0) {
        return {
          ok: false,
          error:
            'No copies are currently available to borrow. You can reserve this book instead.',
        };
      }

      const userActiveLoans = loans.filter(
        (l) => l.userId === userId && !l.returnedAt
      );

      if (
        userActiveLoans.some(
          (l) => String(l.bookId) === String(bookId) && l.status === 'Issued'
        )
      ) {
        return { ok: false, error: 'You already have this book borrowed.' };
      }

      if (
        userActiveLoans.some(
          (l) => String(l.bookId) === String(bookId) && l.status === 'Reserved'
        )
      ) {
        return {
          ok: false,
          error: 'You already have an active reservation for this book.',
        };
      }

      const borrowedCount = userActiveLoans.filter(
        (l) => l.status === 'Issued'
      ).length;
      if (borrowedCount >= MAX_BORROWED_BOOKS) {
        return {
          ok: false,
          error: `Borrowing limit reached (${MAX_BORROWED_BOOKS} of ${MAX_BORROWED_BOOKS} books borrowed). Return a book first before borrowing another.`,
        };
      }

      const now = new Date();
      const borrowedAt = formatLocalDateISO(now);
      const dueDate = addDaysISO(now, 14);
      const referenceNumber = `LUM-${now.getFullYear()}-${String(
        Math.floor(1000 + Math.random() * 9000)
      )}`;

      const nextAvailable = targetBook.availableCopies - 1;
      const updatedBook = {
        ...targetBook,
        availableCopies: nextAvailable,
        status: nextAvailable === 0 ? 'Issued' : 'Available',
      };

      const nextBooks = books.map((b) =>
        String(b.id) === String(bookId) ? updatedBook : b
      );

      const newLoan = {
        id: `loan-${Date.now()}`,
        referenceNumber,
        bookId: String(bookId),
        userId,
        status: 'Issued',
        borrowedAt,
        dueDate,
        returnedAt: null,
        renewed: false,
        finePaid: false,
        finePerDay: 10,
      };

      const nextLoans = [newLoan, ...loans];

      setBooks(nextBooks);
      setLoans(nextLoans);
      localStorage.setItem(BOOKS_STORAGE_KEY, JSON.stringify(nextBooks));
      localStorage.setItem(LOANS_STORAGE_KEY, JSON.stringify(nextLoans));

      const receipt = {
        action: 'Borrow',
        bookId: updatedBook.id,
        bookTitle: updatedBook.title,
        bookAuthor: updatedBook.author,
        shelfLocation: updatedBook.shelfLocation,
        status: 'Issued',
        actionDate: borrowedAt,
        dueDate,
        referenceNumber,
      };
      try {
        sessionStorage.setItem(LAST_CONFIRMATION_KEY, JSON.stringify(receipt));
      } catch {
        // Ignore session storage errors
      }

      return { ok: true, loan: newLoan, book: updatedBook, receipt };
    },
    [books, loans]
  );

  const reserveBook = useCallback(
    async ({ bookId, userId }) => {
      await new Promise((resolve) => window.setTimeout(resolve, 450));

      if (!userId) {
        return { ok: false, error: 'You must be logged in to reserve a book.' };
      }

      const targetBook = books.find((b) => String(b.id) === String(bookId));
      if (!targetBook) {
        return { ok: false, error: 'Book could not be found in the catalog.' };
      }

      if (targetBook.availableCopies > 0) {
        return {
          ok: false,
          error:
            'Copies are currently available. Please borrow this book directly instead.',
        };
      }

      const userActiveLoans = loans.filter(
        (l) => l.userId === userId && !l.returnedAt
      );

      if (
        userActiveLoans.some(
          (l) => String(l.bookId) === String(bookId) && l.status === 'Issued'
        )
      ) {
        return { ok: false, error: 'You already have this book borrowed.' };
      }

      if (
        userActiveLoans.some(
          (l) => String(l.bookId) === String(bookId) && l.status === 'Reserved'
        )
      ) {
        return {
          ok: false,
          error: 'You already have an active reservation for this book.',
        };
      }

      const now = new Date();
      const reservedAt = formatLocalDateISO(now);
      const referenceNumber = `RES-${now.getFullYear()}-${String(
        Math.floor(1000 + Math.random() * 9000)
      )}`;

      const newReservation = {
        id: `res-${Date.now()}`,
        referenceNumber,
        bookId: String(bookId),
        userId,
        status: 'Reserved',
        reservedAt,
        dueDate: null,
        returnedAt: null,
        finePerDay: 10,
      };

      const nextLoans = [newReservation, ...loans];
      setLoans(nextLoans);
      localStorage.setItem(LOANS_STORAGE_KEY, JSON.stringify(nextLoans));

      const receipt = {
        action: 'Reserve',
        bookId: targetBook.id,
        bookTitle: targetBook.title,
        bookAuthor: targetBook.author,
        shelfLocation: targetBook.shelfLocation,
        status: 'Reserved',
        actionDate: reservedAt,
        dueDate: null,
        referenceNumber,
      };
      try {
        sessionStorage.setItem(LAST_CONFIRMATION_KEY, JSON.stringify(receipt));
      } catch {
        // Ignore session storage errors
      }

      return { ok: true, loan: newReservation, book: targetBook, receipt };
    },
    [books, loans]
  );

  const renewLoan = useCallback(
    async ({ loanId, userId }) => {
      await new Promise((resolve) => window.setTimeout(resolve, 400));

      const targetLoan = loans.find(
        (l) => l.id === loanId && l.userId === userId
      );
      if (!targetLoan || targetLoan.status !== 'Issued' || targetLoan.returnedAt) {
        return { ok: false, error: 'Active loan could not be found.' };
      }

      if (targetLoan.renewed) {
        return {
          ok: false,
          error: 'This book has already been renewed once (maximum 1 renewal per loan).',
        };
      }

      const daysOverdue = calculateOverdueDays(targetLoan.dueDate);
      if (daysOverdue > 0) {
        return {
          ok: false,
          error: 'Overdue books cannot be renewed. Please return the book and clear any fine.',
        };
      }

      if (hasWaitingReservation(targetLoan.bookId, userId)) {
        return {
          ok: false,
          error: 'Cannot renew because another member has an active reservation waiting.',
        };
      }

      const nextDueDate = addDaysToISODate(targetLoan.dueDate, 14);
      const updatedLoan = {
        ...targetLoan,
        dueDate: nextDueDate,
        renewed: true,
        renewedAt: formatLocalDateISO(new Date()),
      };

      const nextLoans = loans.map((l) => (l.id === loanId ? updatedLoan : l));
      setLoans(nextLoans);
      localStorage.setItem(LOANS_STORAGE_KEY, JSON.stringify(nextLoans));

      return { ok: true, loan: updatedLoan };
    },
    [loans, hasWaitingReservation]
  );

  const cancelReservation = useCallback(
    async ({ loanId, userId }) => {
      await new Promise((resolve) => window.setTimeout(resolve, 350));

      const target = loans.find(
        (l) =>
          l.id === loanId &&
          l.userId === userId &&
          l.status === 'Reserved' &&
          !l.returnedAt
      );

      if (!target) {
        return { ok: false, error: 'Reservation could not be found.' };
      }

      const nextLoans = loans.filter((l) => l.id !== loanId);
      setLoans(nextLoans);
      localStorage.setItem(LOANS_STORAGE_KEY, JSON.stringify(nextLoans));

      return { ok: true };
    },
    [loans]
  );

  const payFine = useCallback(
    async ({ loanId, userId }) => {
      await new Promise((resolve) => window.setTimeout(resolve, 400));

      const target = loans.find((l) => l.id === loanId && l.userId === userId);
      if (!target) {
        return { ok: false, error: 'Loan record could not be found.' };
      }

      const daysOverdue = calculateOverdueDays(target.dueDate, target.returnedAt);
      if (daysOverdue <= 0) {
        return { ok: false, error: 'This loan has no overdue fine to pay.' };
      }

      if (target.finePaid) {
        return { ok: false, error: 'This fine has already been paid.' };
      }

      const paidAmount = calculateFineAmount(daysOverdue, target.finePerDay);
      const updated = {
        ...target,
        finePaid: true,
        paidAt: formatLocalDateISO(new Date()),
        paidAmount,
      };

      const nextLoans = loans.map((l) => (l.id === loanId ? updated : l));
      setLoans(nextLoans);
      localStorage.setItem(LOANS_STORAGE_KEY, JSON.stringify(nextLoans));

      return { ok: true, loan: updated, paidAmount };
    },
    [loans]
  );

  const addBook = useCallback(
    async ({
      title,
      author,
      category,
      language,
      isbn,
      year,
      description,
      shelfLocation,
      totalCopies,
    }) => {
      await new Promise((resolve) => window.setTimeout(resolve, 350));

      const normalizedNewIsbn = normalizeIsbn(isbn);
      if (books.some((b) => normalizeIsbn(b.isbn) === normalizedNewIsbn)) {
        return {
          ok: false,
          field: 'isbn',
          error:
            'A book with this ISBN already exists in the catalog. Enter a unique ISBN.',
        };
      }

      const copiesNum = Number(totalCopies);
      if (!Number.isInteger(copiesNum) || copiesNum <= 0) {
        return {
          ok: false,
          field: 'totalCopies',
          error: 'Total copies must be a positive whole number (1 or more).',
        };
      }

      const newBook = {
        id: String(Date.now()),
        title: title.trim(),
        author: author.trim(),
        category,
        language,
        isbn: isbn.trim(),
        year: Number(year),
        description: description.trim(),
        shelfLocation: shelfLocation.trim(),
        totalCopies: copiesNum,
        availableCopies: copiesNum,
        status: 'Available',
        coverGradient:
          CATEGORY_GRADIENTS[category] ||
          'linear-gradient(135deg, #1E3A5F 0%, #3B82F6 100%)',
      };

      const nextBooks = [newBook, ...books];
      setBooks(nextBooks);
      localStorage.setItem(BOOKS_STORAGE_KEY, JSON.stringify(nextBooks));

      return { ok: true, book: newBook };
    },
    [books]
  );

  const updateBook = useCallback(
    async ({
      id,
      title,
      author,
      category,
      language,
      isbn,
      year,
      description,
      shelfLocation,
      totalCopies,
    }) => {
      await new Promise((resolve) => window.setTimeout(resolve, 350));

      const target = books.find((b) => String(b.id) === String(id));
      if (!target) {
        return { ok: false, error: 'Book could not be found in the catalog.' };
      }

      const normalizedNewIsbn = normalizeIsbn(isbn);
      if (
        books.some(
          (b) =>
            String(b.id) !== String(id) &&
            normalizeIsbn(b.isbn) === normalizedNewIsbn
        )
      ) {
        return {
          ok: false,
          field: 'isbn',
          error:
            'Another book in the catalog already uses this ISBN. Enter a unique ISBN.',
        };
      }

      const copiesNum = Number(totalCopies);
      const issuedCopies = Math.max(0, target.totalCopies - target.availableCopies);
      if (!Number.isInteger(copiesNum) || copiesNum <= 0) {
        return {
          ok: false,
          field: 'totalCopies',
          error: 'Total copies must be a positive whole number (1 or more).',
        };
      }
      if (copiesNum < issuedCopies) {
        return {
          ok: false,
          field: 'totalCopies',
          error: `Total copies cannot be less than the ${issuedCopies} currently issued ${
            issuedCopies === 1 ? 'copy' : 'copies'
          }.`,
        };
      }

      const nextAvailable = copiesNum - issuedCopies;
      const hasWaitingRes = loans.some(
        (l) =>
          String(l.bookId) === String(id) &&
          l.status === 'Reserved' &&
          !l.returnedAt
      );
      const nextStatus =
        nextAvailable > 0
          ? 'Available'
          : hasWaitingRes
          ? 'Reserved'
          : 'Issued';

      const updatedBook = {
        ...target,
        title: title.trim(),
        author: author.trim(),
        category,
        language,
        isbn: isbn.trim(),
        year: Number(year),
        description: description.trim(),
        shelfLocation: shelfLocation.trim(),
        totalCopies: copiesNum,
        availableCopies: nextAvailable,
        status: nextStatus,
        coverGradient:
          CATEGORY_GRADIENTS[category] || target.coverGradient,
      };

      const nextBooks = books.map((b) =>
        String(b.id) === String(id) ? updatedBook : b
      );
      setBooks(nextBooks);
      localStorage.setItem(BOOKS_STORAGE_KEY, JSON.stringify(nextBooks));

      return { ok: true, book: updatedBook };
    },
    [books, loans]
  );

  const deleteBook = useCallback(
    async ({ id }) => {
      await new Promise((resolve) => window.setTimeout(resolve, 350));

      const target = books.find((b) => String(b.id) === String(id));
      if (!target) {
        return { ok: false, error: 'Book could not be found in the catalog.' };
      }

      const activeIssuedLoans = loans.filter(
        (l) =>
          String(l.bookId) === String(id) &&
          l.status === 'Issued' &&
          !l.returnedAt
      ).length;
      const issuedByCount = Math.max(0, target.totalCopies - target.availableCopies);
      const issuedCount = Math.max(activeIssuedLoans, issuedByCount);

      if (issuedCount > 0) {
        return {
          ok: false,
          error: `Cannot delete "${target.title}" because ${issuedCount} ${
            issuedCount === 1 ? 'copy is' : 'copies are'
          } currently issued. All copies must be returned before deleting this book.`,
        };
      }

      const nextBooks = books.filter((b) => String(b.id) !== String(id));
      setBooks(nextBooks);
      localStorage.setItem(BOOKS_STORAGE_KEY, JSON.stringify(nextBooks));

      return { ok: true, title: target.title };
    },
    [books, loans]
  );

  const returnLoan = useCallback(
    async ({ loanId }) => {
      await new Promise((resolve) => window.setTimeout(resolve, 400));

      const targetLoan = loans.find(
        (l) => l.id === loanId && l.status === 'Issued' && !l.returnedAt
      );
      if (!targetLoan) {
        return { ok: false, error: 'Active loan record could not be found.' };
      }

      const todayISO = formatLocalDateISO(new Date());
      const daysOverdue = calculateOverdueDays(targetLoan.dueDate, todayISO);
      const fineAmount = calculateFineAmount(daysOverdue, targetLoan.finePerDay);

      const updatedLoan = {
        ...targetLoan,
        status: 'Returned',
        returnedAt: todayISO,
      };

      const nextLoans = loans.map((l) => (l.id === loanId ? updatedLoan : l));

      const targetBook = books.find(
        (b) => String(b.id) === String(targetLoan.bookId)
      );
      let nextBooks = books;
      if (targetBook) {
        const nextAvailable = Math.min(
          targetBook.totalCopies,
          targetBook.availableCopies + 1
        );
        const updatedBook = {
          ...targetBook,
          availableCopies: nextAvailable,
          status: nextAvailable > 0 ? 'Available' : targetBook.status,
        };
        nextBooks = books.map((b) =>
          String(b.id) === String(targetBook.id) ? updatedBook : b
        );
      }

      setLoans(nextLoans);
      setBooks(nextBooks);
      localStorage.setItem(LOANS_STORAGE_KEY, JSON.stringify(nextLoans));
      localStorage.setItem(BOOKS_STORAGE_KEY, JSON.stringify(nextBooks));

      return {
        ok: true,
        loan: updatedLoan,
        daysOverdue,
        fineAmount,
        bookTitle: targetBook?.title || 'Book',
      };
    },
    [loans, books]
  );

  const toggleWishlist = useCallback(
    ({ bookId, userId }) => {
      if (!userId) return { added: false };
      const key = String(bookId);
      const current = wishlists[userId] || [];
      const exists = current.includes(key);
      const nextUserList = exists
        ? current.filter((id) => id !== key)
        : [...current, key];

      const nextWishlists = { ...wishlists, [userId]: nextUserList };
      setWishlists(nextWishlists);
      try {
        localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(nextWishlists));
      } catch {
        // Ignore storage errors
      }
      return { added: !exists };
    },
    [wishlists]
  );

  return (
    <LibraryContext.Provider
      value={{
        books,
        loans,
        getBookById,
        getUserWishlistIds,
        getUserBookState,
        hasWaitingReservation,
        borrowBook,
        reserveBook,
        renewLoan,
        cancelReservation,
        payFine,
        addBook,
        updateBook,
        deleteBook,
        returnLoan,
        toggleWishlist,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibrary() {
  const context = useContext(LibraryContext);
  if (!context) {
    throw new Error('useLibrary must be used within a LibraryProvider');
  }
  return context;
}
