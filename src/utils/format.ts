import { format, parseISO } from 'date-fns';
import { da } from 'date-fns/locale';

/**
 * Format number with Danish locale (comma as decimal separator)
 */
export function formatNumber(value: number, decimals: number = 0): string {
  return new Intl.NumberFormat('da-DK', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Format currency with Danish locale
 */
export function formatCurrency(value: number, currency: string = 'DKK'): string {
  return new Intl.NumberFormat('da-DK', {
    style: 'currency',
    currency: currency,
  }).format(value);
}

/**
 * Format date with Danish locale (dd-mm-yyyy)
 */
export function formatDate(date: string | Date): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, 'dd-MM-yyyy', { locale: da });
}

/**
 * Format date and time with Danish locale
 */
export function formatDateTime(date: string | Date): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, 'dd-MM-yyyy HH:mm', { locale: da });
}

/**
 * Format relative date (e.g., "2 dage")
 */
export function formatRelativeDate(date: string | Date): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  const now = new Date();
  const diffInDays = Math.ceil((dateObj.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  
  if (diffInDays === 0) return 'I dag';
  if (diffInDays === 1) return 'I morgen';
  if (diffInDays === -1) return 'I går';
  if (diffInDays > 0) return `${diffInDays} dage`;
  return `${Math.abs(diffInDays)} dage siden`;
}

/**
 * Format percentage with Danish locale
 */
export function formatPercentage(value: number, decimals: number = 1): string {
  return new Intl.NumberFormat('da-DK', {
    style: 'percent',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value / 100);
}

/**
 * Format compact numbers (e.g., 1.2K, 3.4M)
 */
export function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat('da-DK', {
    notation: 'compact',
    compactDisplay: 'short',
  }).format(value);
}