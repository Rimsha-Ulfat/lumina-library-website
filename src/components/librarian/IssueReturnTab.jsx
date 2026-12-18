import { useMemo, useState } from 'react';
import { AlertCircle, BookCheck, RotateCcw, Search } from 'lucide-react';
import { addDaysISO, useLibrary } from '../../context/LibraryContext';
import { useToast } from '../../context/ToastContext';
import { Badge, Button, Card, Dialog, Input } from '../ui';
import {
  MAX_BORROWED_BOOKS,
  calculateFineAmount,
  calculateOverdueDays,
} from '../../utils/catalog';

export function IssueReturnTab({ students }) {
  const { books, loans, borrowBook, returnLoan } = useLibrary();
  const { showToast } = useToast();

  // Issue form state
  const [studentFilter, setStudentFilter] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState(
    students[0]?.id || ''
  );
  const [bookFilter, setBookFilter] = useState('');
  const [selectedBookId, setSelectedBookId] = useState(books[0]?.id || '');
  const [issueError, setIssueError] = useState('');
  const [confirmIssueOpen, setConfirmIssueOpen] = useState(false);

  // Return list state
  const [returnFilter, setReturnFilter] = useState('');
  const [returnTarget, setReturnTarget] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const studentMap = useMemo(
    () => new Map(students.map((s) => [s.id, s])),
    [students]
  );
  const bookMap = useMemo(() => new Map(books.map((b) => [b.id, b])), [books]);

  const activeLoansByUser = useMemo(() => {
    const map = new Map();
    loans.forEach((l) => {
      if (l.status === 'Issued' && !l.returnedAt) {
        const list = map.get(l.userId) || [];
        list.push(l);
        map.set(l.userId, list);
      }
    });
    return map;
  }, [loans]);

  const filteredStudents = useMemo(() => {
    const q = studentFilter.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.universityId.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
    );
  }, [students, studentFilter]);

  const filteredBooks = useMemo(() => {
    const q = bookFilter.trim().toLowerCase();
    if (!q) return books;
    return books.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q)
    );
  }, [books, bookFilter]);

  const effectiveStudentId = filteredStudents.some(
    (s) => s.id === selectedStudentId
  )
    ? selectedStudentId
    : filteredStudents[0]?.id || '';

  const effectiveBookId = filteredBooks.some(
    (b) => String(b.id) === String(selectedBookId)
  )
    ? selectedBookId
    : filteredBooks[0]?.id || '';

  const activeLoansList = useMemo(() => {
    const q = returnFilter.trim().toLowerCase();
    return loans
      .filter((l) => l.status === 'Issued' && !l.returnedAt)
      .map((loan) => {
        const student = studentMap.get(loan.userId);
        const book = bookMap.get(loan.bookId);
        if (!book) return null;
        const daysOverdue = calculateOverdueDays(loan.dueDate);
        const fineAmount = calculateFineAmount(daysOverdue, loan.finePerDay);
        return {
          ...loan,
          studentName: student?.name || loan.userId,
          studentUniversityId: student?.universityId || '—',
          book,
          daysOverdue,
          fineAmount,
        };
      })
      .filter(Boolean)
      .filter((item) => {
        if (!q) return true;
        return (
          item.studentName.toLowerCase().includes(q) ||
          item.studentUniversityId.toLowerCase().includes(q) ||
          item.book.title.toLowerCase().includes(q)
        );
      });
  }, [loans, studentMap, bookMap, returnFilter]);

  const handleRequestIssue = (event) => {
    event.preventDefault();
    setIssueError('');

    const student = studentMap.get(effectiveStudentId);
    const book = bookMap.get(String(effectiveBookId));

    if (!student) {
      setIssueError('Select a student before issuing a book.');
      return;
    }
    if (!book) {
      setIssueError('Select a book before issuing.');
      return;
    }
    if (book.availableCopies <= 0) {
      setIssueError(
        `No copies of "${book.title}" are currently available to issue.`
      );
      return;
    }

    const studentLoans = activeLoansByUser.get(student.id) || [];
    if (
      studentLoans.some((l) => String(l.bookId) === String(book.id))
    ) {
      setIssueError(
        `${student.name} already has "${book.title}" currently issued.`
      );
      return;
    }
    if (studentLoans.length >= MAX_BORROWED_BOOKS) {
      setIssueError(
        `${student.name} already has ${MAX_BORROWED_BOOKS} of ${MAX_BORROWED_BOOKS} active loans. Return a book before issuing another.`
      );
      return;
    }

    setConfirmIssueOpen(true);
  };

  const handleConfirmIssue = async () => {
    const student = studentMap.get(effectiveStudentId);
    const book = bookMap.get(String(effectiveBookId));
    if (!student || !book) return;

    setIsProcessing(true);
    try {
      const result = await borrowBook({ bookId: book.id, userId: student.id });
      if (!result.ok) {
        setConfirmIssueOpen(false);
        setIssueError(result.error);
        return;
      }

      setConfirmIssueOpen(false);
      showToast({
        variant: 'success',
        title: 'Book issued',
        message: `"${book.title}" issued to ${student.name}. Due on ${result.receipt.dueDate}.`,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmReturn = async () => {
    if (!returnTarget) return;
    setIsProcessing(true);
    try {
      const result = await returnLoan({ loanId: returnTarget.id });
      if (!result.ok) {
        showToast({
          variant: 'error',
          title: 'Return failed',
          message: result.error,
        });
        setReturnTarget(null);
        return;
      }

      const fineText =
        result.daysOverdue > 0
          ? `Overdue by ${result.daysOverdue} ${
              result.daysOverdue === 1 ? 'day' : 'days'
            } — fine calculated: Rs. ${result.fineAmount}.`
          : 'Returned on time (no overdue fine).';

      showToast({
        variant: 'success',
        title: 'Book returned',
        message: `"${result.bookTitle}" marked returned. ${fineText}`,
      });
      setReturnTarget(null);
    } finally {
      setIsProcessing(false);
    }
  };

  const selectedStudent = studentMap.get(effectiveStudentId);
  const selectedBook = bookMap.get(String(effectiveBookId));
  const expectedDueDate = addDaysISO(new Date(), 14);

  return (
    <div className="issue-return-grid">
      {/* Issue Book Card */}
      <Card padding="md">
        <Card.Header
          title="Issue a Book"
          subtitle="Select a student and an available book for a 14-day loan."
          action={<BookCheck size={20} color="var(--color-primary)" aria-hidden="true" />}
        />
        <Card.Body>
          {issueError && (
            <div className="lib-alert" role="alert" style={{ marginBottom: '16px' }}>
              <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{issueError}</span>
            </div>
          )}

          <form className="issue-form" onSubmit={handleRequestIssue} noValidate>
            <div className="issue-picker-group">
              <Input
                id="issue-student-search"
                label="Search Student"
                type="search"
                placeholder="Type student name, ID, or email..."
                value={studentFilter}
                onChange={(e) => {
                  setStudentFilter(e.target.value);
                  setIssueError('');
                }}
                leftIcon={<Search size={16} />}
              />
              <Input
                id="issue-student-select"
                label="Select Student"
                as="select"
                required
                value={effectiveStudentId}
                onChange={(e) => {
                  setSelectedStudentId(e.target.value);
                  setIssueError('');
                }}
                options={
                  filteredStudents.length > 0
                    ? filteredStudents.map((s) => {
                        const count = (activeLoansByUser.get(s.id) || []).length;
                        return {
                          value: s.id,
                          label: `${s.name} (${s.universityId}) — ${count}/${MAX_BORROWED_BOOKS} loans`,
                        };
                      })
                    : [{ value: '', label: 'No matching students' }]
                }
              />
            </div>

            <div className="issue-picker-group">
              <Input
                id="issue-book-search"
                label="Search Book"
                type="search"
                placeholder="Type book title, author, or ISBN..."
                value={bookFilter}
                onChange={(e) => {
                  setBookFilter(e.target.value);
                  setIssueError('');
                }}
                leftIcon={<Search size={16} />}
              />
              <Input
                id="issue-book-select"
                label="Select Book"
                as="select"
                required
                value={effectiveBookId}
                onChange={(e) => {
                  setSelectedBookId(e.target.value);
                  setIssueError('');
                }}
                options={
                  filteredBooks.length > 0
                    ? filteredBooks.map((b) => ({
                        value: b.id,
                        label: `${b.title} — ${b.availableCopies}/${b.totalCopies} available`,
                      }))
                    : [{ value: '', label: 'No matching books' }]
                }
              />
            </div>

            <Button type="submit" variant="accent" size="lg" leftIcon={<BookCheck size={18} />}>
              Issue Book
            </Button>
          </form>
        </Card.Body>
      </Card>

      {/* Return Book Card */}
      <Card padding="md">
        <Card.Header
          title="Return a Book"
          subtitle="Select an active loan to record its return and calculate any overdue fine."
          action={<RotateCcw size={20} color="var(--color-primary)" aria-hidden="true" />}
        />
        <Card.Body>
          <div style={{ marginBottom: '16px' }}>
            <Input
              id="return-loan-search"
              label="Filter active loans"
              type="search"
              placeholder="Search by student name, ID, or book title..."
              value={returnFilter}
              onChange={(e) => setReturnFilter(e.target.value)}
              leftIcon={<Search size={16} />}
            />
          </div>

          {activeLoansList.length === 0 ? (
            <div className="lib-empty" role="status">
              <p style={{ margin: 0, fontWeight: 600 }}>No active loans match this filter.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {activeLoansList.map((item) => (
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
                    <Badge
                      variant={item.daysOverdue > 0 ? 'overdue' : 'issued'}
                      label={
                        item.daysOverdue > 0
                          ? `Overdue ${item.daysOverdue}d (Rs. ${item.fineAmount})`
                          : 'Issued'
                      }
                    />
                  </div>
                  <div className="lib-mobile-card__meta">
                    <span>Borrowed: {item.borrowedAt}</span>
                    <span>Due: {item.dueDate}</span>
                  </div>
                  <div style={{ marginTop: '4px' }}>
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<RotateCcw size={15} />}
                      onClick={() => setReturnTarget(item)}
                    >
                      Return
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </Card.Body>
      </Card>

      {/* Confirm Issue Dialog */}
      <Dialog
        open={confirmIssueOpen}
        onClose={() => !isProcessing && setConfirmIssueOpen(false)}
        title="Confirm Book Issue"
        description="Confirm issuing this book for a 14-day university loan."
        icon={<BookCheck size={20} color="var(--color-primary)" />}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={isProcessing}
              onClick={() => setConfirmIssueOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="accent"
              loading={isProcessing}
              onClick={handleConfirmIssue}
            >
              {isProcessing ? 'Issuing...' : 'Confirm Issue'}
            </Button>
          </>
        }
      >
        {selectedStudent && selectedBook && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <p style={{ margin: 0 }}>
              <strong>Student:</strong> {selectedStudent.name} ({selectedStudent.universityId})
            </p>
            <p style={{ margin: 0 }}>
              <strong>Book:</strong> {selectedBook.title}
            </p>
            <p style={{ margin: 0 }}>
              <strong>Due date:</strong> {expectedDueDate} (14 days from today)
            </p>
          </div>
        )}
      </Dialog>

      {/* Confirm Return Dialog */}
      <Dialog
        open={Boolean(returnTarget)}
        onClose={() => !isProcessing && setReturnTarget(null)}
        title="Confirm Book Return"
        description="Verify the loan return and any overdue fine below."
        icon={<RotateCcw size={20} color="var(--color-primary)" />}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={isProcessing}
              onClick={() => setReturnTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="accent"
              loading={isProcessing}
              onClick={handleConfirmReturn}
            >
              {isProcessing ? 'Returning...' : 'Confirm Return'}
            </Button>
          </>
        }
      >
        {returnTarget && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <p style={{ margin: 0 }}>
              <strong>Book:</strong> {returnTarget.book.title}
            </p>
            <p style={{ margin: 0 }}>
              <strong>Student:</strong> {returnTarget.studentName} ({returnTarget.studentUniversityId})
            </p>
            <p style={{ margin: 0 }}>
              <strong>Due date:</strong> {returnTarget.dueDate}
            </p>
            <p style={{ margin: 0 }}>
              <strong>Overdue fine:</strong>{' '}
              {returnTarget.daysOverdue > 0
                ? `Rs. ${returnTarget.fineAmount} (${returnTarget.daysOverdue} days late at Rs. 10/day)`
                : 'Rs. 0 (on time)'}
            </p>
          </div>
        )}
      </Dialog>
    </div>
  );
}
