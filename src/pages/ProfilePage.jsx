import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BadgeCheck,
  BookOpen,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Save,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, Dialog, Input } from '../components/ui';
import { MAX_BORROWED_BOOKS, getUserLoanSummary } from '../utils/catalog';
import { getPasswordStrength } from '../utils/password';
import './AuthPages.css';
import './ProfilePage.css';

export function ProfilePage() {
  const { user, updateProfile, changePassword, logout } = useAuth();
  const { books, loans } = useLibrary();
  const { showToast } = useToast();
  const navigate = useNavigate();

  // Profile Edit State
  const [name, setName] = useState(user?.name || '');
  const [universityId, setUniversityId] = useState(user?.universityId || '');
  const [profileTouched, setProfileTouched] = useState({});
  const [profileErrors, setProfileErrors] = useState({});
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Change Password State
  const [pwValues, setPwValues] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [pwTouched, setPwTouched] = useState({});
  const [pwErrors, setPwErrors] = useState({});
  const [pwFormError, setPwFormError] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [isSavingPw, setIsSavingPw] = useState(false);

  // Logout Dialog
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  const { activeBorrowed, overdueLoans } = useMemo(
    () => getUserLoanSummary(loans, books, user?.id),
    [loans, books, user?.id]
  );

  const validateProfileField = (field, value) => {
    if (field === 'name' && !value.trim()) {
      return 'Enter your full name.';
    }
    if (field === 'universityId' && !value.trim()) {
      return 'Enter your university ID (for example, ST-2024-0142).';
    }
    return '';
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    const nameErr = validateProfileField('name', name);
    const idErr = validateProfileField('universityId', universityId);
    setProfileTouched({ name: true, universityId: true });
    setProfileErrors({ name: nameErr, universityId: idErr });

    if (nameErr || idErr) return;

    setIsSavingProfile(true);
    try {
      const result = await updateProfile({ name, universityId });
      if (!result.ok) {
        showToast({
          variant: 'error',
          title: 'Could not update profile',
          message: result.error,
        });
        return;
      }

      showToast({
        variant: 'success',
        title: 'Profile updated',
        message: 'Your name and university ID have been saved.',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const validatePwField = (field, value, all = pwValues) => {
    switch (field) {
      case 'currentPassword':
        return value ? '' : 'Enter your current password.';
      case 'newPassword':
        if (!value) return 'Enter a new password with at least 8 characters.';
        if (value.length < 8) return 'New password must be at least 8 characters long.';
        return '';
      case 'confirmPassword':
        if (!value) return 'Confirm your new password.';
        if (value !== all.newPassword) {
          return 'Passwords do not match. Re-enter the same new password.';
        }
        return '';
      default:
        return '';
    }
  };

  const handlePwChange = (field) => (e) => {
    const nextVal = e.target.value;
    const nextAll = { ...pwValues, [field]: nextVal };
    setPwValues(nextAll);
    setPwFormError('');

    if (pwTouched[field]) {
      setPwErrors((prev) => ({
        ...prev,
        [field]: validatePwField(field, nextVal, nextAll),
      }));
    }
    if (field === 'newPassword' && pwTouched.confirmPassword) {
      setPwErrors((prev) => ({
        ...prev,
        confirmPassword: validatePwField('confirmPassword', nextAll.confirmPassword, nextAll),
      }));
    }
  };

  const handlePwBlur = (field) => () => {
    setPwTouched((prev) => ({ ...prev, [field]: true }));
    setPwErrors((prev) => ({
      ...prev,
      [field]: validatePwField(field, pwValues[field], pwValues),
    }));
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setPwFormError('');

    const curErr = validatePwField('currentPassword', pwValues.currentPassword, pwValues);
    const newErr = validatePwField('newPassword', pwValues.newPassword, pwValues);
    const confErr = validatePwField('confirmPassword', pwValues.confirmPassword, pwValues);

    setPwTouched({
      currentPassword: true,
      newPassword: true,
      confirmPassword: true,
    });
    setPwErrors({
      currentPassword: curErr,
      newPassword: newErr,
      confirmPassword: confErr,
    });

    if (curErr || newErr || confErr) return;

    setIsSavingPw(true);
    try {
      const result = await changePassword({
        currentPassword: pwValues.currentPassword,
        newPassword: pwValues.newPassword,
      });

      if (!result.ok) {
        if (result.field) {
          setPwErrors((prev) => ({ ...prev, [result.field]: result.error }));
        } else {
          setPwFormError(result.error);
        }
        return;
      }

      setPwValues({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwTouched({});
      setPwErrors({});
      showToast({
        variant: 'success',
        title: 'Password updated',
        message: 'Your password has been changed successfully.',
      });
    } finally {
      setIsSavingPw(false);
    }
  };

  const handleConfirmLogout = () => {
    setLogoutDialogOpen(false);
    logout();
    showToast({
      variant: 'info',
      title: 'Signed out',
      message: 'You have been logged out of Lumina Library.',
    });
    navigate('/');
  };

  const strength = getPasswordStrength(pwValues.newPassword);
  const StrengthIcon = strength.icon;

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div>
          <h1 className="profile-header__title">Member Profile</h1>
          <p className="profile-header__subtitle">
            Manage your account information, password, and library membership limits.
          </p>
        </div>
        <Badge
          variant={user?.role === 'librarian' ? 'available' : 'info'}
          label={user?.role === 'librarian' ? 'Librarian Account' : 'Student Account'}
        />
      </div>

      <div className="profile-grid">
        <div className="profile-stack">
          {/* Account Details Card */}
          <Card padding="md">
            <Card.Header
              title="Account Details"
              subtitle="Update your display name and university ID."
            />
            <Card.Body>
              <div className="profile-readonly" style={{ marginBottom: '20px' }}>
                <div className="profile-readonly__item">
                  <span className="profile-readonly__label">University Email</span>
                  <span className="profile-readonly__value">{user?.email}</span>
                </div>
                <div className="profile-readonly__item">
                  <span className="profile-readonly__label">Role</span>
                  <span className="profile-readonly__value" style={{ textTransform: 'capitalize' }}>
                    {user?.role}
                  </span>
                </div>
              </div>

              <form className="profile-form" onSubmit={handleProfileSubmit} noValidate>
                <Input
                  id="profile-name"
                  label="Full Name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setName(val);
                    if (profileTouched.name) {
                      setProfileErrors((prev) => ({
                        ...prev,
                        name: validateProfileField('name', val),
                      }));
                    }
                  }}
                  onBlur={() => {
                    setProfileTouched((prev) => ({ ...prev, name: true }));
                    setProfileErrors((prev) => ({
                      ...prev,
                      name: validateProfileField('name', name),
                    }));
                  }}
                  error={profileErrors.name}
                  leftIcon={<User size={18} />}
                />

                <Input
                  id="profile-university-id"
                  label="University ID"
                  type="text"
                  required
                  value={universityId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setUniversityId(val);
                    if (profileTouched.universityId) {
                      setProfileErrors((prev) => ({
                        ...prev,
                        universityId: validateProfileField('universityId', val),
                      }));
                    }
                  }}
                  onBlur={() => {
                    setProfileTouched((prev) => ({ ...prev, universityId: true }));
                    setProfileErrors((prev) => ({
                      ...prev,
                      universityId: validateProfileField('universityId', universityId),
                    }));
                  }}
                  error={profileErrors.universityId}
                  leftIcon={<BadgeCheck size={18} />}
                />

                <div>
                  <Button
                    type="submit"
                    variant="accent"
                    loading={isSavingProfile}
                    leftIcon={<Save size={18} />}
                  >
                    {isSavingProfile ? 'Saving...' : 'Save changes'}
                  </Button>
                </div>
              </form>
            </Card.Body>
          </Card>

          {/* Change Password Card */}
          <Card padding="md">
            <Card.Header
              title="Change Password"
              subtitle="Use at least 8 characters with letters and numbers."
            />
            <Card.Body>
              {pwFormError && (
                <div className="auth-banner auth-banner--error" role="alert">
                  <AlertCircle className="auth-banner__icon" size={18} aria-hidden="true" />
                  <span>{pwFormError}</span>
                </div>
              )}

              <form className="profile-form" onSubmit={handlePasswordSubmit} noValidate>
                <Input
                  id="profile-current-pw"
                  label="Current Password"
                  type={showCurrentPw ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={pwValues.currentPassword}
                  onChange={handlePwChange('currentPassword')}
                  onBlur={handlePwBlur('currentPassword')}
                  error={pwErrors.currentPassword}
                  leftIcon={<Lock size={18} />}
                  rightElement={
                    <button
                      type="button"
                      className="auth-password-toggle"
                      onClick={() => setShowCurrentPw((prev) => !prev)}
                      aria-label={showCurrentPw ? 'Hide current password' : 'Show current password'}
                      aria-pressed={showCurrentPw}
                    >
                      {showCurrentPw ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                    </button>
                  }
                />

                <Input
                  id="profile-new-pw"
                  label="New Password"
                  type={showNewPw ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={pwValues.newPassword}
                  onChange={handlePwChange('newPassword')}
                  onBlur={handlePwBlur('newPassword')}
                  error={pwErrors.newPassword}
                  leftIcon={<KeyRound size={18} />}
                  rightElement={
                    <button
                      type="button"
                      className="auth-password-toggle"
                      onClick={() => setShowNewPw((prev) => !prev)}
                      aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
                      aria-pressed={showNewPw}
                    >
                      {showNewPw ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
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
                  id="profile-confirm-pw"
                  label="Confirm New Password"
                  type={showConfirmPw ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={pwValues.confirmPassword}
                  onChange={handlePwChange('confirmPassword')}
                  onBlur={handlePwBlur('confirmPassword')}
                  error={pwErrors.confirmPassword}
                  leftIcon={<Lock size={18} />}
                  rightElement={
                    <button
                      type="button"
                      className="auth-password-toggle"
                      onClick={() => setShowConfirmPw((prev) => !prev)}
                      aria-label={showConfirmPw ? 'Hide confirm password' : 'Show confirm password'}
                      aria-pressed={showConfirmPw}
                    >
                      {showConfirmPw ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                    </button>
                  }
                />

                <div>
                  <Button
                    type="submit"
                    variant="primary"
                    loading={isSavingPw}
                    leftIcon={<KeyRound size={18} />}
                  >
                    {isSavingPw ? 'Updating password...' : 'Change password'}
                  </Button>
                </div>
              </form>
            </Card.Body>
          </Card>
        </div>

        {/* Sidebar: Borrowing Limits + Logout */}
        <div className="profile-stack">
          <Card padding="md">
            <Card.Header
              title="Borrowing Limits"
              subtitle="University circulation rules"
              action={<BookOpen size={20} color="var(--color-primary)" aria-hidden="true" />}
            />
            <Card.Body>
              <ul className="profile-limits-list">
                <li>
                  Maximum active loans: <strong>{MAX_BORROWED_BOOKS} books</strong>
                </li>
                <li>
                  Currently borrowed:{' '}
                  <strong>
                    {activeBorrowed.length} of {MAX_BORROWED_BOOKS}
                  </strong>{' '}
                  ({overdueLoans.length} overdue)
                </li>
                <li>
                  Loan duration: <strong>14 days</strong> per borrow
                </li>
                <li>
                  Renewals: <strong>1 renewal (+14 days)</strong> if not overdue or reserved
                </li>
                <li>
                  Overdue fine: <strong>Rs. 10 per overdue day</strong>
                </li>
              </ul>
            </Card.Body>
          </Card>

          <Card padding="md">
            <Card.Header
              title="Session"
              subtitle="Sign out from Lumina Library on this browser."
            />
            <Card.Body>
              <div className="profile-logout-box">
                <Button
                  variant="secondary"
                  fullWidth
                  leftIcon={<LogOut size={18} />}
                  onClick={() => setLogoutDialogOpen(true)}
                >
                  Logout
                </Button>
              </div>
            </Card.Body>
          </Card>
        </div>
      </div>

      {/* Logout Confirmation Dialog */}
      <Dialog
        open={logoutDialogOpen}
        onClose={() => setLogoutDialogOpen(false)}
        title="Confirm Sign Out"
        description="Are you sure you want to log out of your Lumina Library account?"
        icon={<LogOut size={22} color="var(--color-primary)" />}
        footer={
          <>
            <Button variant="secondary" onClick={() => setLogoutDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="accent" onClick={handleConfirmLogout}>
              Confirm Logout
            </Button>
          </>
        }
      >
        <p style={{ margin: 0 }}>
          Your saved loans, reservations, and wishlist remain stored in this browser for when you sign back in.
        </p>
      </Dialog>
    </div>
  );
}
