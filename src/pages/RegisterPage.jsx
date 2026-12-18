import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BadgeCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, Card, Input } from '../components/ui';
import { getPasswordStrength } from '../utils/password';
import './AuthPages.css';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ROLE_OPTIONS = [
  { value: 'student', label: 'Student' },
  { value: 'librarian', label: 'Librarian' },
];

export function RegisterPage() {
  const { register, isEmailRegistered } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [values, setValues] = useState({
    fullName: '',
    universityId: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student',
  });

  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateField = (name, value, allValues = values) => {
    switch (name) {
      case 'fullName':
        if (!value.trim()) {
          return 'Enter your full name as shown on your university ID card.';
        }
        return '';
      case 'universityId':
        if (!value.trim()) {
          return 'Enter your university ID (for example, ST-2024-0142 or LIB-1004).';
        }
        return '';
      case 'email': {
        const trimmed = value.trim();
        if (!trimmed) {
          return 'Enter your university email address.';
        }
        if (!EMAIL_REGEX.test(trimmed)) {
          return 'Enter a valid email address with an @ symbol and domain (for example, name@lumina.edu).';
        }
        if (isEmailRegistered(trimmed)) {
          return 'This email is already registered. Sign in instead or use a different email.';
        }
        return '';
      }
      case 'password':
        if (!value) {
          return 'Create a password with at least 8 characters.';
        }
        if (value.length < 8) {
          return 'Password must be at least 8 characters long.';
        }
        return '';
      case 'confirmPassword':
        if (!value) {
          return 'Re-enter your password to confirm it.';
        }
        if (value !== allValues.password) {
          return 'Passwords do not match. Re-enter the same password in both fields.';
        }
        return '';
      case 'role':
        if (!value) {
          return 'Select whether you are registering as a Student or Librarian.';
        }
        return '';
      default:
        return '';
    }
  };

  const handleChange = (name) => (event) => {
    const nextValue = event.target.value;
    const nextValues = { ...values, [name]: nextValue };
    setValues(nextValues);
    setFormError('');

    if (touched[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: validateField(name, nextValue, nextValues),
      }));
    }

    // Re-check confirmPassword match if password changes after confirmPassword was touched
    if (name === 'password' && touched.confirmPassword) {
      setErrors((prev) => ({
        ...prev,
        confirmPassword: validateField('confirmPassword', nextValues.confirmPassword, nextValues),
      }));
    }
  };

  const handleBlur = (name) => () => {
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({
      ...prev,
      [name]: validateField(name, values[name], values),
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const fieldNames = [
      'fullName',
      'universityId',
      'email',
      'password',
      'confirmPassword',
      'role',
    ];

    const nextTouched = {};
    const nextErrors = {};
    let hasError = false;

    for (const name of fieldNames) {
      nextTouched[name] = true;
      const msg = validateField(name, values[name], values);
      nextErrors[name] = msg;
      if (msg) hasError = true;
    }

    setTouched(nextTouched);
    setErrors(nextErrors);

    if (hasError) {
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await register(values);
      if (!result.ok) {
        if (result.field) {
          setErrors((prev) => ({ ...prev, [result.field]: result.error }));
        } else {
          setFormError(result.error);
        }
        return;
      }

      showToast({
        variant: 'success',
        title: 'Account created',
        message: 'Your Lumina Library account is ready. Please log in to continue.',
      });

      navigate('/login', {
        replace: true,
        state: { prefillEmail: result.user.email },
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const strength = getPasswordStrength(values.password);
  const StrengthIcon = strength.icon;

  return (
    <div className="auth-layout">
      <Card padding="lg">
        <div className="auth-card__header">
          <h1 className="auth-card__title">Create a Lumina Library account</h1>
          <p className="auth-card__subtitle">
            Register with your university ID to borrow books, manage loans, or administer the catalog.
          </p>
        </div>

        {formError && (
          <div className="auth-banner auth-banner--error" role="alert">
            <AlertCircle className="auth-banner__icon" size={18} aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <Input
            id="register-full-name"
            label="Full Name"
            type="text"
            required
            autoComplete="name"
            placeholder="e.g., Nethmi Fernando"
            value={values.fullName}
            onChange={handleChange('fullName')}
            onBlur={handleBlur('fullName')}
            error={errors.fullName}
            leftIcon={<User size={18} />}
          />

          <Input
            id="register-university-id"
            label="University ID"
            type="text"
            required
            placeholder="e.g., ST-2026-0310"
            value={values.universityId}
            onChange={handleChange('universityId')}
            onBlur={handleBlur('universityId')}
            error={errors.universityId}
            leftIcon={<BadgeCheck size={18} />}
          />

          <Input
            id="register-email"
            label="University Email"
            type="email"
            required
            autoComplete="email"
            placeholder="e.g., nethmi@lumina.edu"
            value={values.email}
            onChange={handleChange('email')}
            onBlur={handleBlur('email')}
            error={errors.email}
            leftIcon={<Mail size={18} />}
          />

          <Input
            id="register-role"
            label="Role"
            as="select"
            required
            options={ROLE_OPTIONS}
            value={values.role}
            onChange={handleChange('role')}
            onBlur={handleBlur('role')}
            error={errors.role}
            helperText="Students can search, reserve, and borrow books. Librarians manage the catalog and returns."
          />

          <Input
            id="register-password"
            label="Password"
            type={showPassword ? 'text' : 'password'}
            required
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={values.password}
            onChange={handleChange('password')}
            onBlur={handleBlur('password')}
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

          <div
            className={`password-strength password-strength--${strength.level}`}
            aria-live="polite"
          >
            <div className="password-strength__top">
              <span>Password strength</span>
              <span className="password-strength__label">
                <StrengthIcon size={16} aria-hidden="true" />
                <span>{strength.label}</span>
              </span>
            </div>
            <div className="password-strength__bars" aria-hidden="true">
              {[1, 2, 3].map((bar) => (
                <span
                  key={bar}
                  className={`password-strength__bar ${
                    strength.bars >= bar ? 'password-strength__bar--active' : ''
                  }`.trim()}
                />
              ))}
            </div>
            <p className="password-strength__hint">{strength.hint}</p>
          </div>

          <Input
            id="register-confirm-password"
            label="Confirm Password"
            type={showConfirmPassword ? 'text' : 'password'}
            required
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={values.confirmPassword}
            onChange={handleChange('confirmPassword')}
            onBlur={handleBlur('confirmPassword')}
            error={errors.confirmPassword}
            leftIcon={<Lock size={18} />}
            rightElement={
              <button
                type="button"
                className="auth-password-toggle"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                aria-pressed={showConfirmPassword}
              >
                {showConfirmPassword ? (
                  <EyeOff size={18} aria-hidden="true" />
                ) : (
                  <Eye size={18} aria-hidden="true" />
                )}
              </button>
            }
          />

          <Button
            type="submit"
            variant="accent"
            size="lg"
            fullWidth
            loading={isSubmitting}
            leftIcon={<UserPlus size={18} />}
          >
            {isSubmitting ? 'Creating account...' : 'Create Account'}
          </Button>
        </form>

        <p className="auth-switch">
          Already have an account?{' '}
          <Link to="/login" className="auth-switch__link">
            Sign in here
          </Link>
        </p>
      </Card>

      <Card padding="md">
        <Card.Header
          title="Library Membership Rules"
          subtitle="What your Lumina Library account includes."
        />
        <Card.Body>
          <ul style={{ marginLeft: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <li>Borrow up to <strong>3 books</strong> at a time.</li>
            <li>Standard loan duration is <strong>14 days</strong> from checkout.</li>
            <li>Overdue returns incur a fine of <strong>Rs. 10 per day</strong>.</li>
            <li>
              Accounts are stored locally in your browser via <code>localStorage</code>.
            </li>
          </ul>
        </Card.Body>
      </Card>
    </div>
  );
}
