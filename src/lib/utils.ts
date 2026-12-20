import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format a date string in IST (Indian Standard Time)
 */
export function formatISTDate(dateInput: string | Date | number, formatStr: 'full' | 'short' | 'date-only' | 'time-only' = 'full'): string {
  try {
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return 'TBD';

    const options: Intl.DateTimeFormatOptions = {
      timeZone: 'Asia/Kolkata',
    };

    if (formatStr === 'date-only') {
      return d.toLocaleDateString('en-IN', {
        ...options,
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }

    if (formatStr === 'time-only') {
      return d.toLocaleTimeString('en-IN', {
        ...options,
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }) + ' IST';
    }

    if (formatStr === 'short') {
      return d.toLocaleDateString('en-IN', {
        ...options,
        day: 'numeric',
        month: 'short',
      });
    }

    return d.toLocaleString('en-IN', {
      ...options,
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }) + ' IST';
  } catch {
    return String(dateInput);
  }
}

/**
 * Calculate countdown string e.g. "2d 05h 32m"
 */
export function getCountdown(targetDate: string | Date): { expired: boolean; text: string; days: number; hours: number; minutes: number } {
  const target = new Date(targetDate).getTime();
  const now = new Date().getTime();
  const diff = target - now;

  if (diff <= 0) {
    return { expired: true, text: 'Deadline Passed', days: 0, hours: 0, minutes: 0 };
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  const text = `${days > 0 ? `${days}d ` : ''}${hours.toString().padStart(2, '0')}h ${minutes.toString().padStart(2, '0')}m`;
  return { expired: false, text, days, hours, minutes };
}

/**
 * Get deterministic initials and color for avatar
 */
export function getAvatarData(name: string = 'Campus Student', id: string = '') {
  const cleanName = name.trim();
  const parts = cleanName.split(/\s+/);
  let initials = '';
  if (parts.length >= 2) {
    initials = (parts[0][0] + parts[1][0]).toUpperCase();
  } else if (cleanName.length > 0) {
    initials = cleanName.substring(0, 2).toUpperCase();
  } else {
    initials = 'CC';
  }

  const colors = [
    { bg: 'bg-[#4F78FF]', text: 'text-white' }, // Blue
    { bg: 'bg-[#FFC83D]', text: 'text-black' }, // Yellow
    { bg: 'bg-[#A855F7]', text: 'text-white' }, // Purple
    { bg: 'bg-[#22C55E]', text: 'text-white' }, // Green
    { bg: 'bg-[#0A0A0A]', text: 'text-white' }, // Black
  ];

  let hash = 0;
  const str = id || name;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const colorIndex = Math.abs(hash) % colors.length;

  return {
    initials,
    color: colors[colorIndex],
  };
}

/**
 * Format relative time
 */
export function formatRelativeTime(dateInput: string | Date): string {
  try {
    const d = new Date(dateInput);
    const now = new Date();
    const diffSec = Math.floor((now.getTime() - d.getTime()) / 1000);

    if (diffSec < 60) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return formatISTDate(d, 'date-only');
  } catch {
    return 'Recently';
  }
}
