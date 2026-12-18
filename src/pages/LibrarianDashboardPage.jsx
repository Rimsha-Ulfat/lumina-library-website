import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  BookPlus,
  CheckCircle2,
  ClipboardList,
  Layers,
  Mail,
  Pencil,
  Search,
  Send,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, Dialog, Input } from '../components/ui';
import { BookFormDialog } from '../components/librarian/BookFormDialog';
import { IssueReturnTab } from '../components/librarian/IssueReturnTab';
import {
  CATEGORIES,
  MAX_BORROWED_BOOKS,
  calculateFineAmount,
  calculateOverdueDays,
  getBookBadgeProps,
} from '../utils/catalog';
import './MyBooksPage.css';
import './LibrarianDashboardPage.css';

const VALID_TABS = ['catalog', 'issue-return', 'overdue', 'members'];

const CATEGORY_FILTER_OPTIONS = [
  { value: 'all', label: 'All categories' },
  ...CATEGORIES.map((c) => ({ value: c, label: c })),
];

export function LibrarianDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { users } = useAuth();
  const { books, loans, deleteBook } = useLibrary();
  const { showToast } = useToast();

  const rawTab = searchParams.get('tab') || 'catalog';
  const activeTab = VALID_TABS.includes(rawTab) ? rawTab : 'catalog';

  // Catalog filters & dialogs
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState('all');
  const [bookDialogState, setBookDialogState] = useState({ open: false, book: null });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Overdue reminder dialog
  const [reminderTarget, setReminderTarget] = useState(null);
  const [isSendingReminder, setIsSendingReminder] = useState(false);

  // Members search
  const [memberSearch, setMemberSearch] = useState('');

  const selectTab = (tab) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next);
  };

  const students = useMemo(
    () => users.filter((u) => u.role === 'student'),
    [users]
  );

  const studentMap = useMemo(
    () => new Map(students.map((s) => [s.id, s])),
    [students]
  );
  const bookMap = useMemo(() => new Map(books.map((b) => [b.id, b])), [books]);

  // Top summary stats
  const totalBooksCount = books.length;
  const availableCopiesCount = useMemo(
    () => books.reduce((sum, b) => sum + (b.availableCopies || 0), 0),
    [books]
  );
  const activeIssuedLoans = useMemo(
    () => loans.filter((l) => l.status === 'Issued' && !l.returnedAt),
    [loans]
  );
  const overdueList = useMemo(() => {
    return activeIssuedLoans
      .map((loan) => {
        const book = bookMap.get(loan.bookId);
        const student = studentMap.get(loan.userId);
        if (!book) return null;
        const daysOverdue = calculateOverdueDays(loan.dueDate);
        if (daysOverdue <= 0) return null;
        return {
          ...loan,
          book,
          studentName: student?.name || loan.userId,
          studentEmail: student?.email || '',
          studentUniversityId: student?.universityId || '—',
          daysOverdue,
          fineAmount: calculateFineAmount(daysOverdue, loan.finePerDay),
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.daysOverdue - a.daysOverdue);
  }, [activeIssuedLoans, bookMap, studentMap]);

  // Filtered Catalog
  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return books.filter((book) => {
      if (catalogCategory !== 'all' && book.category !== catalogCategory) {
        return false;
      }
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.isbn.toLowerCase().includes(q)
      );
    });
  }, [books, catalogSearch, catalogCategory]);

  // Delete check helper
  const getDeleteBlockCount = (book) => {
    if (!book) return 0;
    const loanIssued = activeIssuedLoans.filter(
      (l) => String(l.bookId) === String(book.id)
    ).length;
    const countIssued = Math.max(0, book.totalCopies - book.availableCopies);
    return Math.max(loanIssued, countIssued);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const result = await deleteBook({ id: deleteTarget.id });
      if (!result.ok) {
        showToast({
          variant: 'error',
          title: 'Cannot delete book',
          message: result.error,
        });
        setDeleteTarget(null);
        return;
      }

      showToast({
        variant: 'success',
        title: 'Book deleted',
        message: `"${result.title}" was removed from the catalog.`,
      });
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmReminder = async () => {
    if (!reminderTarget) return;
    setIsSendingReminder(true);
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      showToast({
        variant: 'success',
        title: 'Reminder sent',
        message: `Overdue reminder sent to ${reminderTarget.studentName}${
          reminderTarget.studentEmail ? ` (${reminderTarget.studentEmail})` : ''
        } for "${reminderTarget.book.title}".`,
      });
      setReminderTarget(null);
    } finally {
      setIsSendingReminder(false);
    }
  };

  // Filtered Members
  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return students
      .map((s) => ({
        ...s,
        activeLoansCount: activeIssuedLoans.filter((l) => l.userId === s.id).length,
      }))
      .filter((s) => {
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          s.universityId.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q)
        );
      });
  }, [students, activeIssuedLoans, memberSearch]);

  const deleteIssuedCount = getDeleteBlockCount(deleteTarget);

  return (
    <div className="librarian-page">
      <div className="librarian-header">
        <div>
          <h1 className="librarian-header__title">Librarian Dashboard</h1>
          <p className="librarian-header__subtitle">
            Manage catalog holdings, issue and return books, and monitor overdue loans.
          </p>
        </div>
        <Badge variant="available" label="Librarian Access" />
      </div>

      {/* 4 Summary Cards */}
      <section className="lib-summary-grid" aria-label="Library overview metrics">
        <Card padding="sm">
          <div className="lib-stat-card">
            <span className="lib-stat-card__icon" aria-hidden="true">
              <BookOpen size={22} />
            </span>
            <div>
              <span className="lib-stat-card__label">Total books</span>
              <p className="lib-stat-card__value">{totalBooksCount}</p>
            </div>
          </div>
        </Card>

        <Card padding="sm">
          <div className="lib-stat-card">
            <span
              className="lib-stat-card__icon lib-stat-card__icon--success"
              aria-hidden="true"
            >
              <CheckCircle2 size={22} />
            </span>
            <div>
              <span className="lib-stat-card__label">Available copies</span>
              <p className="lib-stat-card__value">{availableCopiesCount}</p>
            </div>
          </div>
        </Card>

        <Card padding="sm">
          <div className="lib-stat-card">
            <span
              className="lib-stat-card__icon lib-stat-card__icon--info"
              aria-hidden="true"
            >
              <Layers size={22} />
            </span>
            <div>
              <span className="lib-stat-card__label">Issued books</span>
              <p className="lib-stat-card__value">{activeIssuedLoans.length}</p>
            </div>
          </div>
        </Card>

        <Card padding="sm">
          <div className="lib-stat-card">
            <span
              className="lib-stat-card__icon lib-stat-card__icon--error"
              aria-hidden="true"
            >
              <AlertTriangle size={22} />
            </span>
            <div>
              <span className="lib-stat-card__label">Overdue books</span>
              <p className="lib-stat-card__value">{overdueList.length}</p>
            </div>
          </div>
        </Card>
      </section>

      {/* Tabs */}
      <div className="tabs-bar" role="tablist" aria-label="Librarian sections">
        <button
          type="button"
          role="tab"
          id="lib-tab-catalog"
          aria-selected={activeTab === 'catalog'}
          className={`tab-btn ${activeTab === 'catalog' ? 'tab-btn--active' : ''}`.trim()}
          onClick={() => selectTab('catalog')}
        >
          <BookOpen size={18} aria-hidden="true" />
          <span>Catalog</span>
          <span className="tab-btn__count">{books.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          id="lib-tab-issue-return"
          aria-selected={activeTab === 'issue-return'}
          className={`tab-btn ${
            activeTab === 'issue-return' ? 'tab-btn--active' : ''
          }`.trim()}
          onClick={() => selectTab('issue-return')}
        >
          <ClipboardList size={18} aria-hidden="true" />
          <span>Issue / Return</span>
        </button>

        <button
          type="button"
          role="tab"
          id="lib-tab-overdue"
          aria-selected={activeTab === 'overdue'}
          className={`tab-btn ${activeTab === 'overdue' ? 'tab-btn--active' : ''}`.trim()}
          onClick={() => selectTab('overdue')}
        >
          <AlertTriangle size={18} aria-hidden="true" />
          <span>Overdue</span>
          <span className="tab-btn__count">{overdueList.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          id="lib-tab-members"
          aria-selected={activeTab === 'members'}
          className={`tab-btn ${activeTab === 'members' ? 'tab-btn--active' : ''}`.trim()}
          onClick={() => selectTab('members')}
        >
          <Users size={18} aria-hidden="true" />
          <span>Members</span>
          <span className="tab-btn__count">{students.length}</span>
        </button>
      </div>

      {/* Catalog Tab */}
      {activeTab === 'catalog' && (
        <Card padding="md" role="tabpanel" aria-labelledby="lib-tab-catalog">
          <div className="lib-toolbar">
            <div className="lib-toolbar__filters">
              <Input
                id="lib-catalog-search"
                label="Search catalog"
                type="search"
                placeholder="Search title, author, or ISBN..."
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                leftIcon={<Search size={18} />}
              />
              <Input
                id="lib-catalog-category"
                label="Category"
                as="select"
                options={CATEGORY_FILTER_OPTIONS}
                value={catalogCategory}
                onChange={(e) => setCatalogCategory(e.target.value)}
              />
            </div>

            <Button
              variant="accent"
              size="lg"
              leftIcon={<BookPlus size={18} />}
              onClick={() => setBookDialogState({ open: true, book: null })}
            >
              Add book
            </Button>
          </div>

          {filteredCatalog.length === 0 ? (
            <div className="lib-empty" role="status">
              <p style={{ margin: 0, fontWeight: 600 }}>
                No books match your search or category filter.
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setCatalogSearch('');
                  setCatalogCategory('all');
                }}
              >
                Reset filters
              </Button>
            </div>
          ) : (
            <>
              <div className="lib-table-wrap">
                <table className="lib-table">
                  <thead>
                    <tr>
                      <th scope="col">Book</th>
                      <th scope="col">Category</th>
                      <th scope="col">Total</th>
                      <th scope="col">Available</th>
                      <th scope="col">Status</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCatalog.map((book) => {
                      const badge = getBookBadgeProps(book);
                      return (
                        <tr key={book.id}>
                          <td>
                            <div className="lib-book-cell">
                              <span
                                className="lib-cover-swatch"
                                style={{ background: book.coverGradient }}
                                aria-hidden="true"
                              />
                              <div>
                                <Link to={`/books/${book.id}`} style={{ fontWeight: 700 }}>
                                  {book.title}
                                </Link>
                                <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
                                  {book.author} &middot; {book.shelfLocation}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>{book.category}</td>
                          <td>{book.totalCopies}</td>
                          <td>{book.availableCopies}</td>
                          <td>
                            <Badge variant={badge.variant} label={badge.label} />
                          </td>
                          <td>
                            <div className="lib-row-actions">
                              <Button
                                variant="secondary"
                                size="sm"
                                leftIcon={<Pencil size={14} />}
                                onClick={() => setBookDialogState({ open: true, book })}
                              >
                                Edit
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                leftIcon={<Trash2 size={14} />}
                                onClick={() => setDeleteTarget(book)}
                              >
                                Delete
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="lib-mobile-list">
                {filteredCatalog.map((book) => {
                  const badge = getBookBadgeProps(book);
                  return (
                    <article key={book.id} className="lib-mobile-card">
                      <div className="lib-mobile-card__top">
                        <div className="lib-book-cell">
                          <span
                            className="lib-cover-swatch"
                            style={{ background: book.coverGradient }}
                            aria-hidden="true"
                          />
                          <div>
                            <Link to={`/books/${book.id}`} style={{ fontWeight: 700 }}>
                              {book.title}
                            </Link>
                            <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
                              {book.author}
                            </div>
                          </div>
                        </div>
                        <Badge variant={badge.variant} label={badge.label} />
                      </div>
                      <div className="lib-mobile-card__meta">
                        <span>{book.category}</span>
                        <span>
                          {book.availableCopies} / {book.totalCopies} available
                        </span>
                        <span>Shelf {book.shelfLocation}</span>
                      </div>
                      <div className="lib-row-actions" style={{ marginTop: '4px' }}>
                        <Button
                          variant="secondary"
                          size="sm"
                          leftIcon={<Pencil size={14} />}
                          onClick={() => setBookDialogState({ open: true, book })}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          leftIcon={<Trash2 size={14} />}
                          onClick={() => setDeleteTarget(book)}
                        >
                          Delete
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </Card>
      )}

      {/* Issue / Return Tab */}
      {activeTab === 'issue-return' && (
        <div role="tabpanel" aria-labelledby="lib-tab-issue-return">
          <IssueReturnTab students={students} />
        </div>
      )}

      {/* Overdue Tab */}
      {activeTab === 'overdue' && (
        <Card padding="md" role="tabpanel" aria-labelledby="lib-tab-overdue">
          <Card.Header
            title="Overdue Loans"
            subtitle="Active loans past their 14-day due date (Rs. 10 per overdue day)."
          />
          <Card.Body>
            {overdueList.length === 0 ? (
              <div className="lib-empty" role="status">
                <CheckCircle2 size={32} color="var(--color-success)" aria-hidden="true" />
                <p style={{ margin: 0, fontWeight: 700, color: 'var(--color-text)' }}>
                  No overdue books right now.
                </p>
              </div>
            ) : (
              <>
                <div className="lib-table-wrap">
                  <table className="lib-table">
                    <thead>
                      <tr>
                        <th scope="col">Student</th>
                        <th scope="col">Book title</th>
                        <th scope="col">Due date</th>
                        <th scope="col">Days overdue</th>
                        <th scope="col">Fine so far</th>
                        <th scope="col">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overdueList.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <strong>{item.studentName}</strong>
                            <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
                              {item.studentUniversityId}
                            </div>
                          </td>
                          <td>
                            <Link to={`/books/${item.book.id}`} style={{ fontWeight: 600 }}>
                              {item.book.title}
                            </Link>
                          </td>
                          <td>{item.dueDate}</td>
                          <td>
                            <Badge variant="overdue" label={`${item.daysOverdue} days`} />
                          </td>
                          <td style={{ fontWeight: 700 }}>Rs. {item.fineAmount}</td>
                          <td>
                            <Button
                              variant="accent"
                              size="sm"
                              leftIcon={<Send size={14} />}
                              onClick={() => setReminderTarget(item)}
                            >
                              Send reminder
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="lib-mobile-list">
                  {overdueList.map((item) => (
                    <article key={item.id} className="lib-mobile-card">
                      <div className="lib-mobile-card__top">
                        <div>
                          <strong style={{ color: 'var(--color-primary)' }}>
                            {item.book.title}
                          </strong>
                          <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
                            {item.studentName} ({item.studentUniversityId})
                          </div>
                        </div>
                        <Badge variant="overdue" label={`${item.daysOverdue}d overdue`} />
                      </div>
                      <div className="lib-mobile-card__meta">
                        <span>Due: {item.dueDate}</span>
                        <span>
                          Fine so far: <strong>Rs. {item.fineAmount}</strong>
                        </span>
                      </div>
                      <div style={{ marginTop: '4px' }}>
                        <Button
                          variant="accent"
                          size="sm"
                          leftIcon={<Send size={14} />}
                          onClick={() => setReminderTarget(item)}
                        >
                          Send reminder
                        </Button>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
          </Card.Body>
        </Card>
      )}

      {/* Members Tab */}
      {activeTab === 'members' && (
        <Card padding="md" role="tabpanel" aria-labelledby="lib-tab-members">
          <div className="lib-toolbar">
            <div style={{ flex: 1, maxWidth: '460px' }}>
              <Input
                id="lib-members-search"
                label="Search registered students"
                type="search"
                placeholder="Search by name, university ID, or email..."
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                leftIcon={<Search size={18} />}
              />
            </div>
          </div>

          {filteredMembers.length === 0 ? (
            <div className="lib-empty" role="status">
              <p style={{ margin: 0, fontWeight: 600 }}>No matching students found.</p>
            </div>
          ) : (
            <>
              <div className="lib-table-wrap">
                <table className="lib-table">
                  <thead>
                    <tr>
                      <th scope="col">Name</th>
                      <th scope="col">University ID</th>
                      <th scope="col">Email</th>
                      <th scope="col">Active loans</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMembers.map((member) => (
                      <tr key={member.id}>
                        <td style={{ fontWeight: 700 }}>{member.name}</td>
                        <td>{member.universityId}</td>
                        <td>{member.email}</td>
                        <td>
                          <Badge
                            variant={
                              member.activeLoansCount >= MAX_BORROWED_BOOKS
                                ? 'warning'
                                : 'info'
                            }
                            label={`${member.activeLoansCount} of ${MAX_BORROWED_BOOKS}`}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="lib-mobile-list">
                {filteredMembers.map((member) => (
                  <article key={member.id} className="lib-mobile-card">
                    <div className="lib-mobile-card__top">
                      <strong>{member.name}</strong>
                      <Badge
                        variant={
                          member.activeLoansCount >= MAX_BORROWED_BOOKS
                            ? 'warning'
                            : 'info'
                        }
                        label={`${member.activeLoansCount}/${MAX_BORROWED_BOOKS} loans`}
                      />
                    </div>
                    <div className="lib-mobile-card__meta">
                      <span>ID: {member.universityId}</span>
                      <span>{member.email}</span>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </Card>
      )}

      {/* Add / Edit Book Dialog */}
      <BookFormDialog
        open={bookDialogState.open}
        book={bookDialogState.book}
        onClose={() => setBookDialogState({ open: false, book: null })}
      />

      {/* Delete Book Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        title={deleteTarget ? `Delete "${deleteTarget.title}"?` : 'Delete Book'}
        description="Removing a book permanently deletes it from the Lumina Library catalog."
        icon={<Trash2 size={20} color="var(--color-error)" />}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={isDeleting}
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="accent"
              disabled={deleteIssuedCount > 0}
              loading={isDeleting}
              onClick={handleConfirmDelete}
            >
              {isDeleting ? 'Deleting...' : 'Confirm Delete'}
            </Button>
          </>
        }
      >
        {deleteTarget &&
          (deleteIssuedCount > 0 ? (
            <div className="lib-alert" role="alert">
              <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>
                Cannot delete <strong>{deleteTarget.title}</strong> because{' '}
                {deleteIssuedCount}{' '}
                {deleteIssuedCount === 1 ? 'copy is' : 'copies are'} currently issued. All copies must be returned before you can delete this title.
              </span>
            </div>
          ) : (
            <p style={{ margin: 0 }}>
              Are you sure you want to delete <strong>{deleteTarget.title}</strong> by{' '}
              {deleteTarget.author} (ISBN: {deleteTarget.isbn})?
            </p>
          ))}
      </Dialog>

      {/* Send Overdue Reminder Dialog */}
      <Dialog
        open={Boolean(reminderTarget)}
        onClose={() => !isSendingReminder && setReminderTarget(null)}
        title="Send Overdue Reminder"
        description="Send a reminder notice to the student (simulated email notification)."
        icon={<Mail size={20} color="var(--color-primary)" />}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={isSendingReminder}
              onClick={() => setReminderTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="accent"
              loading={isSendingReminder}
              onClick={handleConfirmReminder}
            >
              {isSendingReminder ? 'Sending...' : 'Confirm Send'}
            </Button>
          </>
        }
      >
        {reminderTarget && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <p style={{ margin: 0 }}>
              <strong>Student:</strong> {reminderTarget.studentName} (
              {reminderTarget.studentEmail || reminderTarget.studentUniversityId})
            </p>
            <p style={{ margin: 0 }}>
              <strong>Book:</strong> {reminderTarget.book.title}
            </p>
            <p style={{ margin: 0 }}>
              <strong>Overdue:</strong> {reminderTarget.daysOverdue} days (Fine so far: Rs.{' '}
              {reminderTarget.fineAmount})
            </p>
          </div>
        )}
      </Dialog>
    </div>
  );
}
