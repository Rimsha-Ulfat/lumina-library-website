import { Shield, ShieldAlert, ShieldCheck } from 'lucide-react';

export function getPasswordStrength(password) {
  if (!password) {
    return {
      level: 'weak',
      bars: 0,
      label: 'Not set',
      hint: 'Use at least 8 characters, mixing uppercase, lowercase, and numbers.',
      icon: Shield,
    };
  }

  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1;

  if (password.length < 8 || score <= 1) {
    return {
      level: 'weak',
      bars: 1,
      label: 'Weak',
      hint: 'Must be at least 8 characters. Add uppercase letters and numbers.',
      icon: ShieldAlert,
    };
  }

  if (score === 2) {
    return {
      level: 'fair',
      bars: 2,
      label: 'Fair',
      hint: 'Meets minimum length. Add a number or symbol for a stronger password.',
      icon: Shield,
    };
  }

  return {
    level: 'strong',
    bars: 3,
    label: 'Strong',
    hint: 'Good length and character mix.',
    icon: ShieldCheck,
  };
}
