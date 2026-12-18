import { createContext, useCallback, useContext, useState } from 'react';
import seededUsers from '../data/users.json';

const USERS_STORAGE_KEY = 'lumina_users';
const CURRENT_USER_STORAGE_KEY = 'lumina_current_user';
const REMEMBERED_EMAIL_KEY = 'lumina_remembered_email';

const AuthContext = createContext(null);

function sanitizeUser(user) {
  if (!user) return null;
  const { password: _password, ...safeUser } = user;
  return safeUser;
}

function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(seededUsers));
      return seededUsers;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(seededUsers));
      return seededUsers;
    }
    // Ensure all seeded demo accounts remain available even if localStorage predated them
    const existingEmails = new Set(parsed.map((u) => u.email.toLowerCase()));
    const missingSeeded = seededUsers.filter(
      (u) => !existingEmails.has(u.email.toLowerCase())
    );
    if (missingSeeded.length > 0) {
      const merged = [...missingSeeded, ...parsed];
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(merged));
      return merged;
    }
    return parsed;
  } catch {
    return seededUsers;
  }
}

function loadCurrentUser() {
  try {
    const raw = localStorage.getItem(CURRENT_USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getRememberedEmail() {
  try {
    return localStorage.getItem(REMEMBERED_EMAIL_KEY) || '';
  } catch {
    return '';
  }
}

export function AuthProvider({ children }) {
  const [users, setUsers] = useState(loadUsers);
  const [user, setUser] = useState(loadCurrentUser);

  const isEmailRegistered = useCallback(
    (email) => {
      const normalized = email.trim().toLowerCase();
      return users.some((u) => u.email.toLowerCase() === normalized);
    },
    [users]
  );

  const login = useCallback(
    async ({ email, password, rememberMe = false }) => {
      // Brief async pause so loading state is visible to the user
      await new Promise((resolve) => window.setTimeout(resolve, 450));

      const normalizedEmail = email.trim().toLowerCase();
      const matched = users.find(
        (u) => u.email.toLowerCase() === normalizedEmail && u.password === password
      );

      if (!matched) {
        return {
          ok: false,
          error:
            'Incorrect email or password. Check your details or use one of the demo accounts below.',
        };
      }

      const safeUser = sanitizeUser(matched);
      setUser(safeUser);
      localStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(safeUser));

      if (rememberMe) {
        localStorage.setItem(REMEMBERED_EMAIL_KEY, normalizedEmail);
      } else {
        localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      }

      return { ok: true, user: safeUser };
    },
    [users]
  );

  const register = useCallback(
    async ({ fullName, universityId, email, password, role }) => {
      await new Promise((resolve) => window.setTimeout(resolve, 400));

      const normalizedEmail = email.trim().toLowerCase();
      if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
        return {
          ok: false,
          field: 'email',
          error:
            'An account with this email already exists. Try signing in or use a different email.',
        };
      }

      const newUser = {
        id: `u-${role}-${Date.now()}`,
        name: fullName.trim(),
        email: normalizedEmail,
        password,
        role,
        universityId: universityId.trim(),
        department: role === 'librarian' ? 'Central University Library' : 'General Studies',
      };

      const nextUsers = [...users, newUser];
      setUsers(nextUsers);
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(nextUsers));

      return { ok: true, user: sanitizeUser(newUser) };
    },
    [users]
  );

  const updateProfile = useCallback(
    async ({ name, universityId }) => {
      await new Promise((resolve) => window.setTimeout(resolve, 350));

      if (!user) {
        return { ok: false, error: 'You must be signed in to update your profile.' };
      }

      const trimmedName = name.trim();
      const trimmedId = universityId.trim();
      if (!trimmedName || !trimmedId) {
        return {
          ok: false,
          error: 'Full name and university ID are required.',
        };
      }

      const nextUsers = users.map((u) =>
        u.id === user.id
          ? { ...u, name: trimmedName, universityId: trimmedId }
          : u
      );
      const updatedSafeUser = {
        ...user,
        name: trimmedName,
        universityId: trimmedId,
      };

      setUsers(nextUsers);
      setUser(updatedSafeUser);
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(nextUsers));
      localStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(updatedSafeUser));

      return { ok: true, user: updatedSafeUser };
    },
    [user, users]
  );

  const changePassword = useCallback(
    async ({ currentPassword, newPassword }) => {
      await new Promise((resolve) => window.setTimeout(resolve, 400));

      if (!user) {
        return { ok: false, error: 'You must be signed in to change your password.' };
      }

      const stored = users.find((u) => u.id === user.id);
      if (!stored || stored.password !== currentPassword) {
        return {
          ok: false,
          field: 'currentPassword',
          error:
            'Current password is incorrect. Re-enter your existing password and try again.',
        };
      }

      if (!newPassword || newPassword.length < 8) {
        return {
          ok: false,
          field: 'newPassword',
          error: 'New password must be at least 8 characters long.',
        };
      }

      const nextUsers = users.map((u) =>
        u.id === user.id ? { ...u, password: newPassword } : u
      );

      setUsers(nextUsers);
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(nextUsers));

      return { ok: true };
    },
    [user, users]
  );

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem(CURRENT_USER_STORAGE_KEY);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        users,
        isAuthenticated: Boolean(user),
        isEmailRegistered,
        login,
        register,
        updateProfile,
        changePassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
