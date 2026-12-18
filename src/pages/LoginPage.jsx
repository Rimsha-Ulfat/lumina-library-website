import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Info, Lock, LogIn, Mail } from 'lucide-react';
import { getRememberedEmail, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, Input } from '../components/ui';
import './AuthPages.css';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const DEMO_ACCOUNTS = [
  {
    role: 'Student',
    email: 'student@lumina.edu',
    password: 'Student123',
    badgeVariant: 'info',
  },
  {
    role: 'Student 2',
    email: 'student2@lumina.edu',
    password: 'Student123',
    badgeVariant: 'info',
  },
  {
    role: 'Librarian',
    email: 'librarian@lumina.edu',
    password: 'Librarian123',
    badgeVariant: 'available',
  },
];

function validateEmail(value) {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Enter your university email address (for example, student@lumina.edu).';
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return 'Enter a valid email address with an @ symbol and domain (for example, student@lumina.edu).';
  }
  return '';
}

function validatePassword(value) {
  if (!value) {
    return 'Enter your password to sign in.';
  }
  return '';
}

export function LoginPage() {
  const rememberedEmail = getRememberedEmail();
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const { showToast } = useToast();

  const initialEmail = location.state?.prefillEmail || rememberedEmail || '';
  const redirectMessage = location.state?.message || '';
  const requestedFrom = location.state?.from || '';

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(Boolean(rememberedEmail));
  const [showPassword, setShowPassword] = useState(false);

  const [touched, setTouched] = useState({ email: false, password: false });
  const [errors, setErrors] = useState({ email: '', password: '' });
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleEmailChange = (e) => {
    const next = e.target.value;
    setEmail(next);
    setFormError('');
    if (touched.email) {
      setErrors((prev) => ({ ...prev, email: validateEmail(next) }));
    }
  };

  const handlePasswordChange = (e) => {
    const next = e.target.value;
    setPassword(next);
    setFormError('');
    if (touched.password) {
      setErrors((prev) => ({ ...prev, password: validatePassword(next) }));
    }
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    if (field === 'email') {
      setErrors((prev) => ({ ...prev, email: validateEmail(email) }));
    } else if (field === 'password') {
      setErrors((prev) => ({ ...prev, password: validatePassword(password) }));
    }
  };

  const fillDemoAccount = (account) => {
    setEmail(account.email);
    setPassword(account.password);
    setTouched({ email: true, password: true });
    setErrors({ email: '', password: '' });
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);
    setTouched({ email: true, password: true });
    setErrors({ email: emailError, password: passwordError });
    setFormError('');

    if (emailError || passwordError) {
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await login({ email, password, rememberMe });
      if (!result.ok) {
        setFormError(result.error);
        return;
      }

      showToast({
        variant: 'success',
        title: `Welcome back, ${result.user.name}`,
        message: `Signed in as ${result.user.role}.`,
      });

      const defaultDestination =
        result.user.role === 'librarian' ? '/librarian' : '/home';

      const canReturnToRequested =
        requestedFrom &&
        (requestedFrom !== '/librarian' || result.user.role === 'librarian');

      navigate(canReturnToRequested ? requestedFrom : defaultDestination, {
        replace: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-layout">
      <Card padding="lg">
        <div className="auth-card__header">
          <h1 className="auth-card__title">Sign in to Lumina Library</h1>
          <p className="auth-card__subtitle">
            Enter your university email and password to access your library account.
          </p>
        </div>

        {redirectMessage && (
          <div className="auth-banner auth-banner--warning" role="status">
            <Info className="auth-banner__icon" size={18} aria-hidden="true" />
            <span>{redirectMessage}</span>
          </div>
        )}

        {formError && (
          <div className="auth-banner auth-banner--error" role="alert">
            <AlertCircle className="auth-banner__icon" size={18} aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <Input
            id="login-email"
            label="University Email"
            type="email"
            required
            autoComplete="email"
            placeholder="e.g., student@lumina.edu"
            value={email}
            onChange={handleEmailChange}
            onBlur={() => handleBlur('email')}
            error={errors.email}
            leftIcon={<Mail size={18} />}
          />

          <Input
            id="login-password"
            label="Password"
            type={showPassword ? 'text' : 'password'}
            required
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={handlePasswordChange}
            onBlur={() => handleBlur('password')}
            error={errors.password}
            leftIcon={<Lock size={18} />}
            rightElement={
              <button
                type="button"
                className="auth-password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? (
                  <EyeOff size={18} aria-hidden="true" />
                ) : (
                  <Eye size={18} aria-hidden="true" />
                )}
              </button>
            }
          />

          <div className="auth-checkbox-row">
            <label className="auth-checkbox">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>Remember me on this device</span>
            </label>
          </div>

          <Button
            type="submit"
            variant="accent"
            size="lg"
            fullWidth
            loading={isSubmitting}
            leftIcon={<LogIn size={18} />}
          >
            {isSubmitting ? 'Signing in...' : 'Login'}
          </Button>
        </form>

        <p className="auth-switch">
          New to Lumina Library?{' '}
          <Link to="/register" className="auth-switch__link">
            Create an account
          </Link>
        </p>
      </Card>

      <Card padding="md">
        <Card.Header
          title="Demo Accounts"
          subtitle="Use these seeded credentials to test student and librarian roles."
        />
        <Card.Body>
          <ul className="demo-list">
            {DEMO_ACCOUNTS.map((account) => (
              <li key={account.email} className="demo-item">
                <div className="demo-item__top">
                  <span className="demo-item__role">{account.role}</span>
                  <Badge variant={account.badgeVariant} label={account.role.includes('Librarian') ? 'Staff' : 'Student'} />
                </div>
                <div className="demo-item__creds">
                  <div>
                    <strong>Email:</strong> {account.email}
                  </div>
                  <div>
                    <strong>Password:</strong> {account.password}
                  </div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => fillDemoAccount(account)}
                >
                  Fill credentials
                </Button>
              </li>
            ))}
          </ul>
        </Card.Body>
      </Card>
    </div>
  );
}
