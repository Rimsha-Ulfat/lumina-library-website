import { useEffect, useRef } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button, Card } from '../ui';

/**
 * Guards routes that require authentication and optionally a specific role.
 */
export function ProtectedRoute({ children, requiredRole = null, pageLabel = 'this page' }) {
  const { isAuthenticated, user } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const notifiedRef = useRef(false);

  const isWrongRole = Boolean(
    isAuthenticated && requiredRole && user?.role !== requiredRole
  );

  useEffect(() => {
    if (notifiedRef.current) return;

    if (!isAuthenticated) {
      notifiedRef.current = true;
      showToast({
        variant: 'warning',
        title: 'Sign in required',
        message: `Please log in to access ${pageLabel}.`,
      });
    } else if (isWrongRole) {
      notifiedRef.current = true;
      showToast({
        variant: 'error',
        title:
          requiredRole === 'librarian'
            ? 'Access restricted'
            : 'Student view only',
        message:
          requiredRole === 'librarian'
            ? 'Only librarian accounts can open the Librarian Dashboard.'
            : 'Home is tailored for students. Redirected to the Librarian Dashboard.',
      });
    }
  }, [isAuthenticated, isWrongRole, pageLabel, requiredRole, showToast]);

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname,
          message:
            requiredRole === 'librarian'
              ? 'Please sign in with a librarian account to open the Librarian Dashboard.'
              : `Please sign in to access ${pageLabel}.`,
        }}
      />
    );
  }

  if (isWrongRole && requiredRole === 'librarian') {
    return (
      <Card padding="lg" style={{ maxWidth: '600px', marginInline: 'auto' }}>
        <div
          role="alert"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '16px',
            padding: '24px 8px',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '56px',
              height: '56px',
              borderRadius: '9999px',
              backgroundColor: 'var(--color-error-bg)',
              color: 'var(--color-error)',
            }}
          >
            <ShieldAlert size={28} />
          </span>
          <h1 style={{ margin: 0 }}>Access restricted</h1>
          <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>
            Only logged-in librarians can open the Librarian Dashboard. Your current account ({user?.email}) is registered as a student.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            <Button
              variant="accent"
              leftIcon={<ArrowLeft size={18} />}
              onClick={() => navigate('/home')}
            >
              Back to Home
            </Button>
            <Button variant="secondary" onClick={() => navigate('/login')}>
              Switch account
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  if (isWrongRole) {
    return (
      <Navigate
        to={user?.role === 'librarian' ? '/librarian' : '/home'}
        replace
      />
    );
  }

  return children;
}
