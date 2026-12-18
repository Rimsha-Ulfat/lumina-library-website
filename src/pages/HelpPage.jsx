import { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clock,
  HelpCircle,
  Mail,
  Search,
  Send,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, Card, Input } from '../components/ui';
import './HelpPage.css';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FAQ_ITEMS = [
  {
    id: 'faq-search',
    question: 'How do I search for books in Lumina Library?',
    answer:
      'Use the search bar on the Home or Search page to look up books by title, author, ISBN, or subject. You can narrow results by category, availability, language (English or Urdu), and publication year.',
  },
  {
    id: 'faq-borrow',
    question: 'How do I borrow a book?',
    answer:
      'Sign in with your student account, open a book from the search results, and click "Borrow this book". Review the 14-day due date in the confirmation dialog and confirm to record your loan.',
  },
  {
    id: 'faq-limit',
    question: 'How many books can I borrow at the same time?',
    answer:
      'Each student can have up to 3 active borrowed books at one time. If you reach 3 loans, return one book before borrowing another.',
  },
  {
    id: 'faq-renew',
    question: 'How do I renew a borrowed book?',
    answer:
      'Go to My Books and click "Renew (+14 days)" on an active loan. Each loan can be renewed once, as long as the book is not overdue and no other student has a reservation waiting.',
  },
  {
    id: 'faq-reserve',
    question: 'How do I reserve a book when all copies are issued?',
    answer:
      'If a book shows 0 available copies, open its Book Details page and click "Reserve this book". You can view or cancel active reservations anytime in the Reserved tab of My Books.',
  },
  {
    id: 'faq-fines',
    question: 'How do overdue fines work?',
    answer:
      'Loans are issued for 14 days. Any book kept past its due date incurs a fine of Rs. 10 per overdue day. You can check and settle unpaid fines on the Fines & History page.',
  },
  {
    id: 'faq-overdue',
    question: 'What happens when a book becomes overdue?',
    answer:
      'Overdue books are flagged in My Books and on the navbar notification badge. Overdue loans cannot be renewed online, and Rs. 10 per day is added until the book is returned.',
  },
  {
    id: 'faq-password',
    question: 'How do I reset or change my password?',
    answer:
      'Sign in and open your Profile page from the navbar, then use the Change Password form with your current password and a new password of at least 8 characters. If you cannot sign in, visit the library help desk with your university ID.',
  },
];

export function HelpPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [faqQuery, setFaqQuery] = useState('');
  const [openFaqId, setOpenFaqId] = useState(FAQ_ITEMS[0].id);

  const [contactValues, setContactValues] = useState({
    name: user?.name || '',
    email: user?.email || '',
    message: '',
  });
  const [contactTouched, setContactTouched] = useState({});
  const [contactErrors, setContactErrors] = useState({});
  const [isSending, setIsSending] = useState(false);

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return FAQ_ITEMS;
    return FAQ_ITEMS.filter(
      (item) =>
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q)
    );
  }, [faqQuery]);

  const toggleFaq = (id) => {
    setOpenFaqId((prev) => (prev === id ? null : id));
  };

  const validateContactField = (field, val) => {
    const trimmed = String(val || '').trim();
    if (field === 'name') {
      return trimmed ? '' : 'Enter your name so our library staff know who to reply to.';
    }
    if (field === 'email') {
      if (!trimmed) return 'Enter your email address.';
      if (!EMAIL_REGEX.test(trimmed)) {
        return 'Enter a valid email address (for example, student@lumina.edu).';
      }
      return '';
    }
    if (field === 'message') {
      if (!trimmed) return 'Enter your question or message for the library desk.';
      if (trimmed.length < 10) {
        return 'Please provide at least 10 characters so we can assist you.';
      }
      return '';
    }
    return '';
  };

  const handleContactChange = (field) => (e) => {
    const val = e.target.value;
    setContactValues((prev) => ({ ...prev, [field]: val }));
    if (contactTouched[field]) {
      setContactErrors((prev) => ({
        ...prev,
        [field]: validateContactField(field, val),
      }));
    }
  };

  const handleContactBlur = (field) => () => {
    setContactTouched((prev) => ({ ...prev, [field]: true }));
    setContactErrors((prev) => ({
      ...prev,
      [field]: validateContactField(field, contactValues[field]),
    }));
  };

  const handleContactSubmit = async (event) => {
    event.preventDefault();
    const nameErr = validateContactField('name', contactValues.name);
    const emailErr = validateContactField('email', contactValues.email);
    const msgErr = validateContactField('message', contactValues.message);

    setContactTouched({ name: true, email: true, message: true });
    setContactErrors({ name: nameErr, email: emailErr, message: msgErr });

    if (nameErr || emailErr || msgErr) return;

    setIsSending(true);
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 400));
      showToast({
        variant: 'success',
        title: 'Message received',
        message: 'Thank you! Your inquiry has been logged for the library support desk.',
      });
      setContactValues((prev) => ({ ...prev, message: '' }));
      setContactTouched({});
      setContactErrors({});
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="help-page">
      {/* Intro & FAQ Search */}
      <section className="help-intro" aria-labelledby="help-page-title">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-primary)' }}>
          <HelpCircle size={22} aria-hidden="true" />
          <span style={{ fontSize: 'var(--text-sm)', fontWeight: 700 }}>
            Lumina Library Support
          </span>
        </div>
        <h1 id="help-page-title" className="help-intro__title">
          Help & Frequently Asked Questions
        </h1>
        <p className="help-intro__text">
          Find quick answers on searching the catalog, borrowing rules, renewals, overdue fines,
          and contacting the university library desk.
        </p>

        <div className="help-search-wrap">
          <Input
            id="help-faq-search"
            label="Search help topics"
            type="search"
            placeholder="Type a keyword (e.g., renew, fine, reserve, password)..."
            value={faqQuery}
            onChange={(e) => setFaqQuery(e.target.value)}
            leftIcon={<Search size={18} />}
          />
        </div>
      </section>

      <div className="help-layout">
        {/* Accordion FAQ */}
        <Card padding="md">
          <Card.Header
            title="Frequently Asked Questions"
            subtitle={`${filteredFaqs.length} ${
              filteredFaqs.length === 1 ? 'question' : 'questions'
            } shown`}
          />
          <Card.Body>
            {filteredFaqs.length === 0 ? (
              <div className="faq-empty" role="status">
                <p style={{ margin: 0, fontWeight: 600 }}>
                  No help questions matched &ldquo;{faqQuery}&rdquo;.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setFaqQuery('')}
                >
                  Clear search
                </Button>
              </div>
            ) : (
              <div className="faq-list">
                {filteredFaqs.map((item) => {
                  const isOpen = openFaqId === item.id;
                  const panelId = `${item.id}-panel`;
                  const buttonId = `${item.id}-button`;

                  return (
                    <div
                      key={item.id}
                      className={`faq-item ${isOpen ? 'faq-item--open' : ''}`.trim()}
                    >
                      <button
                        id={buttonId}
                        type="button"
                        className="faq-trigger"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => toggleFaq(item.id)}
                      >
                        <span>{item.question}</span>
                        {isOpen ? (
                          <ChevronUp className="faq-trigger__icon" size={20} aria-hidden="true" />
                        ) : (
                          <ChevronDown className="faq-trigger__icon" size={20} aria-hidden="true" />
                        )}
                      </button>

                      {isOpen && (
                        <div
                          id={panelId}
                          role="region"
                          aria-labelledby={buttonId}
                          className="faq-panel"
                        >
                          <p className="faq-panel__answer">{item.answer}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card.Body>
        </Card>

        {/* Right Sidebar: Borrowing Rules, Opening Hours, Contact Form */}
        <div className="help-sidebar">
          <Card padding="md">
            <Card.Header
              title="Borrowing Rules"
              subtitle="Standard university circulation policy"
              action={<BookOpen size={20} color="var(--color-primary)" aria-hidden="true" />}
            />
            <Card.Body>
              <ul className="help-rules-list">
                <li>
                  <strong>14-day loan period</strong> from the date of issue.
                </li>
                <li>
                  <strong>Maximum 3 books</strong> borrowed per student at a time.
                </li>
                <li>
                  <strong>Rs. 10 per overdue day</strong> after the due date.
                </li>
                <li>
                  <strong>One renewal (+14 days)</strong> allowed if not overdue and no reservation is waiting.
                </li>
              </ul>
            </Card.Body>
          </Card>

          <Card padding="md">
            <Card.Header
              title="Library Opening Hours"
              subtitle="Central Campus Building, Level 1"
              action={<Clock size={20} color="var(--color-primary)" aria-hidden="true" />}
            />
            <Card.Body>
              <ul className="help-hours-list">
                <li>
                  <strong>Monday – Friday:</strong> 8:00 AM – 8:00 PM
                </li>
                <li>
                  <strong>Saturday:</strong> 9:00 AM – 5:00 PM
                </li>
                <li>
                  <strong>Sunday & Public Holidays:</strong> Closed
                </li>
              </ul>
            </Card.Body>
          </Card>

          <Card padding="md">
            <Card.Header
              title="Contact the Library"
              subtitle="Send a question to our circulation and reference desk."
            />
            <Card.Body>
              <form className="help-contact-form" onSubmit={handleContactSubmit} noValidate>
                <Input
                  id="contact-name"
                  label="Your Name"
                  type="text"
                  required
                  placeholder="Enter your full name"
                  value={contactValues.name}
                  onChange={handleContactChange('name')}
                  onBlur={handleContactBlur('name')}
                  error={contactErrors.name}
                  leftIcon={<User size={18} />}
                />

                <Input
                  id="contact-email"
                  label="Email Address"
                  type="email"
                  required
                  placeholder="e.g., student@lumina.edu"
                  value={contactValues.email}
                  onChange={handleContactChange('email')}
                  onBlur={handleContactBlur('email')}
                  error={contactErrors.email}
                  leftIcon={<Mail size={18} />}
                />

                <Input
                  id="contact-message"
                  label="Message"
                  as="textarea"
                  required
                  placeholder="How can our library team help you?"
                  value={contactValues.message}
                  onChange={handleContactChange('message')}
                  onBlur={handleContactBlur('message')}
                  error={contactErrors.message}
                />

                <Button
                  type="submit"
                  variant="accent"
                  loading={isSending}
                  leftIcon={<Send size={18} />}
                >
                  {isSending ? 'Sending message...' : 'Send Message'}
                </Button>
              </form>
            </Card.Body>
          </Card>
        </div>
      </div>
    </div>
  );
}
