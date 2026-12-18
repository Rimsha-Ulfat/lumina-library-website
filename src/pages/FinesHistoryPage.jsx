import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  History,
  Info,
  Receipt,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, Dialog } from '../components/ui';
import {
  FINE_PER_DAY,
  calculateFineAmount,
  calculateOverdueDays,
} from '../utils/catalog';
import './FinesHistoryPage.css';

const HISTORY_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'returned', label: 'Returned on time' },
  { value: 'overdue', label: 'Returned overdue' },
];

export function FinesHistoryPage() {
  const { user } = useAuth();
  const { books, loans, payFine } = useLibrary();
  const { showToast } = useToast();

  const [historyFilter, setHistoryFilter] = useState('all');
  const [payTarget, setPayTarget] = useState(null);
  const [isPaying, setIsPaying] = useState(false);

  const bookMap = useMemo(() => new Map(books.map((b) => [b.id, b])), [books]);

  const fineRecords = useMemo(() => {
    return loans
      .filter((l) => l.userId === user?.id && l.dueDate)
      .map((loan) => {
        const book = bookMap.get(loan.bookId);
        if (!book) return null;
        const daysOverdue = calculateOverdueDays(loan.dueDate, loan.returnedAt);
        if (daysOverdue <= 0) return null;
        const amount = calculateFineAmount(daysOverdue, loan.finePerDay);
        return {
          ...loan,
          book,
          daysOverdue,
          amount,
          isPaid: Boolean(loan.finePaid),
        };
      })
      .filter(Boolean);
  }, [loans, user?.id, bookMap]);

  const unpaidFines = fineRecords.filter((item) => !item.isPaid);
  const totalUnpaidAmount = unpaidFines.reduce((sum, item) => sum + item.amount, 0);
  const activeOverdueCount = fineRecords.filter((item) => !item.returnedAt).length;

  const returnedHistory = useMemo(() => {
    const allReturned = loans
      .filter((l) => l.userId === user?.id && l.returnedAt)
      .map((loan) => {
        const book = bookMap.get(loan.bookId);
        if (!book) return null;
        const daysOverdue = calculateOverdueDays(loan.dueDate, loan.returnedAt);
        const fineAmount = calculateFineAmount(daysOverdue, loan.finePerDay);
        return {
          ...loan,
          book,
          daysOverdue,
          fineAmount,
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.returnedAt.localeCompare(a.returnedAt));

    if (historyFilter === 'returned') {
      return allReturned.filter((item) => item.daysOverdue === 0);
    }
    if (historyFilter === 'overdue') {
      return allReturned.filter((item) => item.daysOverdue > 0);
    }
    return allReturned;
  }, [loans, user?.id, bookMap, historyFilter]);

  const handleConfirmPay = async () => {
    if (!payTarget || !user?.id) return;
    setIsPaying(true);
    try {
      const result = await payFine({ loanId: payTarget.id, userId: user.id });
      if (!result.ok) {
        showToast({
          variant: 'error',
          title: 'Payment failed',
          message: result.error,
        });
        setPayTarget(null);
        return;
      }

      showToast({
        variant: 'success',
        title: 'Fine paid',
        message: `Mock payment of Rs. ${result.paidAmount} recorded for "${payTarget.book.title}".`,
      });
      setPayTarget(null);
    } finally {
      setIsPaying(false);
    }
  };

  return (
    <div className="fines-page">
      <div className="fines-page__header">
        <div>
          <h1 className="fines-page__title">Fines & Borrowing History</h1>
          <p className="fines-page__subtitle">
            Review overdue fines, settle unpaid balances, and inspect past returned books.
          </p>
        </div>
        <Badge
          variant={totalUnpaidAmount > 0 ? 'overdue' : 'available'}
          label={
            totalUnpaidAmount > 0
              ? `Rs. ${totalUnpaidAmount} unpaid`
              : 'No unpaid fines'
          }
        />
      </div>

      {/* Summary Card */}
      <Card padding="md">
        <Card.Header
          title="Fine Summary"
          subtitle="Calculated dynamically from loan due dates"
        />
        <Card.Body>
          <div className="fines-summary-grid">
            <div className="fines-stat">
              <span className="fines-stat__label">Total unpaid fine</span>
              <p
                className={`fines-stat__value ${
                  totalUnpaidAmount > 0 ? 'fines-stat__value--error' : ''
                }`.trim()}
              >
                Rs. {totalUnpaidAmount}
              </p>
              <p className="fines-stat__note">
                {unpaidFines.length} unpaid {unpaidFines.length === 1 ? 'item' : 'items'}
              </p>
            </div>

            <div className="fines-stat">
              <span className="fines-stat__label">Overdue books</span>
              <p className="fines-stat__value">{activeOverdueCount}</p>
              <p className="fines-stat__note">
                {activeOverdueCount === 0
                  ? 'No active books past due date'
                  : 'Currently past due date'}
              </p>
            </div>

            <div className="fines-stat">
              <span className="fines-stat__label">Fine rate rule</span>
              <p className="fines-stat__value">Rs. {FINE_PER_DAY} / day</p>
              <p className="fines-stat__note">
                Charged per overdue day after the 14-day loan period
              </p>
            </div>
          </div>
        </Card.Body>
      </Card>

      {/* Fines Table / Mobile Cards */}
      <Card padding="md">
        <Card.Header
          title="Overdue Fines"
          subtitle="Pay outstanding fines directly or settle at the circulation desk."
          action={<Receipt size={20} color="var(--color-primary)" aria-hidden="true" />}
        />
        <Card.Body>
          {fineRecords.length === 0 ? (
            <div className="fines-empty" role="status">
              <CheckCircle2 size={32} color="var(--color-success)" aria-hidden="true" />
              <p style={{ margin: 0, fontWeight: 700, color: 'var(--color-text)' }}>
                No fines. Great job returning books on time!
              </p>
            </div>
          ) : (
            <>
              <div className="fines-table-wrap">
                <table className="fines-table">
                  <thead>
                    <tr>
                      <th scope="col">Book title</th>
                      <th scope="col">Due date</th>
                      <th scope="col">Days overdue</th>
                      <th scope="col">Fine amount</th>
                      <th scope="col">Status</th>
                      <th scope="col">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fineRecords.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <Link to={`/books/${item.book.id}`} style={{ fontWeight: 600 }}>
                            {item.book.title}
                          </Link>
                          <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
                            {item.returnedAt ? `Returned ${item.returnedAt}` : 'Currently borrowed'}
                          </div>
                        </td>
                        <td>{item.dueDate}</td>
                        <td>{item.daysOverdue} days</td>
                        <td style={{ fontWeight: 700 }}>Rs. {item.amount}</td>
                        <td>
                          <Badge
                            variant={item.isPaid ? 'available' : 'overdue'}
                            icon={item.isPaid ? CheckCircle2 : AlertTriangle}
                            label={item.isPaid ? 'Paid' : 'Unpaid'}
                          />
                        </td>
                        <td>
                          {item.isPaid ? (
                            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
                              Paid {item.paidAt || ''}
                            </span>
                          ) : (
                            <Button
                              variant="accent"
                              size="sm"
                              leftIcon={<CreditCard size={15} />}
                              onClick={() => setPayTarget(item)}
                            >
                              Pay fine
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="fines-mobile-cards">
                {fineRecords.map((item) => (
                  <article key={item.id} className="fine-mobile-card">
                    <div className="fine-mobile-card__top">
                      <Link to={`/books/${item.book.id}`} style={{ fontWeight: 700 }}>
                        {item.book.title}
                      </Link>
                      <Badge
                        variant={item.isPaid ? 'available' : 'overdue'}
                        icon={item.isPaid ? CheckCircle2 : AlertTriangle}
                        label={item.isPaid ? 'Paid' : 'Unpaid'}
                      />
                    </div>
                    <div className="fine-mobile-card__meta">
                      <span>Due: {item.dueDate}</span>
                      <span>Overdue: {item.daysOverdue} days</span>
                      <span>
                        Fine: <strong>Rs. {item.amount}</strong>
                      </span>
                      <span>{item.returnedAt ? `Returned ${item.returnedAt}` : 'Active loan'}</span>
                    </div>
                    {!item.isPaid && (
                      <div style={{ marginTop: '8px' }}>
                        <Button
                          variant="accent"
                          size="sm"
                          fullWidth
                          leftIcon={<CreditCard size={15} />}
                          onClick={() => setPayTarget(item)}
                        >
                          Pay fine (Rs. {item.amount})
                        </Button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </>
          )}
        </Card.Body>
      </Card>

      {/* Borrowing History Section */}
      <Card padding="md">
        <div className="history-header">
          <div>
            <h2 style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <History size={20} aria-hidden="true" />
              <span>Borrowing History</span>
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
              Previously returned books and late-return records.
            </p>
          </div>

          <div className="history-filters" role="group" aria-label="Filter borrowing history">
            {HISTORY_FILTERS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={historyFilter === opt.value}
                className={`history-filter-btn ${
                  historyFilter === opt.value ? 'history-filter-btn--active' : ''
                }`.trim()}
                onClick={() => setHistoryFilter(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <Card.Body>
          {returnedHistory.length === 0 ? (
            <div className="fines-empty" role="status">
              <Info size={28} color="var(--color-info)" aria-hidden="true" />
              <p style={{ margin: 0, fontWeight: 600, color: 'var(--color-text)' }}>
                No returned books match this filter.
              </p>
              {historyFilter !== 'all' && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setHistoryFilter('all')}
                >
                  Show all history
                </Button>
              )}
            </div>
          ) : (
            <>
              <div className="fines-table-wrap">
                <table className="fines-table">
                  <thead>
                    <tr>
                      <th scope="col">Book title</th>
                      <th scope="col">Borrow date</th>
                      <th scope="col">Return date</th>
                      <th scope="col">Fine</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {returnedHistory.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <Link to={`/books/${item.book.id}`} style={{ fontWeight: 600 }}>
                            {item.book.title}
                          </Link>
                        </td>
                        <td>{item.borrowedAt}</td>
                        <td>{item.returnedAt}</td>
                        <td>
                          {item.fineAmount > 0 ? `Rs. ${item.fineAmount}` : 'Rs. 0'}
                        </td>
                        <td>
                          {item.daysOverdue === 0 ? (
                            <Badge variant="available" label="Returned on time" />
                          ) : (
                            <Badge
                              variant={item.finePaid ? 'info' : 'overdue'}
                              label={
                                item.finePaid
                                  ? `Returned late (Paid)`
                                  : `Returned ${item.daysOverdue}d late`
                              }
                            />
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="fines-mobile-cards">
                {returnedHistory.map((item) => (
                  <article key={item.id} className="fine-mobile-card">
                    <div className="fine-mobile-card__top">
                      <Link to={`/books/${item.book.id}`} style={{ fontWeight: 700 }}>
                        {item.book.title}
                      </Link>
                      {item.daysOverdue === 0 ? (
                        <Badge variant="available" label="Returned on time" />
                      ) : (
                        <Badge
                          variant={item.finePaid ? 'info' : 'overdue'}
                          label={item.finePaid ? 'Late (Paid)' : `${item.daysOverdue}d late`}
                        />
                      )}
                    </div>
                    <div className="fine-mobile-card__meta">
                      <span>Borrowed: {item.borrowedAt}</span>
                      <span>Returned: {item.returnedAt}</span>
                      <span>Fine: Rs. {item.fineAmount}</span>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </Card.Body>
      </Card>

      {/* Mock Pay Fine Confirmation Dialog */}
      <Dialog
        open={Boolean(payTarget)}
        onClose={() => !isPaying && setPayTarget(null)}
        title="Confirm Fine Payment"
        description="This is a simulated library payment confirmation. No real payment card details are required."
        icon={<CreditCard size={22} color="var(--color-primary)" />}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={isPaying}
              onClick={() => setPayTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="accent"
              loading={isPaying}
              onClick={handleConfirmPay}
            >
              {isPaying ? 'Processing payment...' : 'Confirm Payment'}
            </Button>
          </>
        }
      >
        {payTarget && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <p style={{ margin: 0 }}>
              <strong>Book:</strong> {payTarget.book.title}
            </p>
            <p style={{ margin: 0 }}>
              <strong>Days overdue:</strong> {payTarget.daysOverdue} days
            </p>
            <p style={{ margin: 0 }}>
              <strong>Amount to pay:</strong> Rs. {payTarget.amount}
            </p>
          </div>
        )}
      </Dialog>
    </div>
  );
}
