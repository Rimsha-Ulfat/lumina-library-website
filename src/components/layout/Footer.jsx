import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './Footer.css';

export function Footer() {
  const { isAuthenticated, user } = useAuth();
  const showLibrarianLink = isAuthenticated && user?.role === 'librarian';

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__grid">
          <div>
            <Link to="/" className="footer__brand">
              <BookOpen size={22} aria-hidden="true" />
              <span>Lumina Library</span>
            </Link>
            <p className="footer__desc">
              University academic library portal for searching holdings, reserving or borrowing
              books, tracking due dates, and managing catalog circulation.
            </p>
            <div className="footer__rules">
              <span>Max 3 active loans per student</span>
              <span>Standard loan period: 14 days</span>
              <span>Overdue fine: Rs. 10 per day</span>
            </div>
          </div>

          <div>
            <h2 className="footer__heading">Catalog & Discovery</h2>
            <ul className="footer__links">
              <li>
                <Link to="/" className="footer__link">Landing</Link>
              </li>
              <li>
                <Link to="/home" className="footer__link">Home / Search</Link>
              </li>
              <li>
                <Link to="/search" className="footer__link">Search Results</Link>
              </li>
              <li>
                <Link to="/books/1" className="footer__link">Book Details</Link>
              </li>
              <li>
                <Link to="/confirm" className="footer__link">Reserve / Borrow Confirmation</Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="footer__heading">Student Services</h2>
            <ul className="footer__links">
              <li>
                <Link to="/my-books" className="footer__link">My Books</Link>
              </li>
              <li>
                <Link to="/fines" className="footer__link">Fines & History</Link>
              </li>
              <li>
                <Link to="/profile" className="footer__link">Profile</Link>
              </li>
              <li>
                <Link to="/help" className="footer__link">Help & Policies</Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="footer__heading">Staff & Access</h2>
            <ul className="footer__links">
              {showLibrarianLink && (
                <li>
                  <Link to="/librarian" className="footer__link">Librarian Dashboard</Link>
                </li>
              )}
              <li>
                <Link to="/login" className="footer__link">Login</Link>
              </li>
              <li>
                <Link to="/register" className="footer__link">Register</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer__bottom">
          <span>&copy; {new Date().getFullYear()} Lumina University Library.</span>
          <span>Open Mon–Sat, 8:00 AM – 8:00 PM</span>
        </div>
      </div>
    </footer>
  );
}
