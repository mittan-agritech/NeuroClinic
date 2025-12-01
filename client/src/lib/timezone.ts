/**
 * Timezone utility functions for NeuroClinic
 * All times are stored in UTC in the database
 * All times are displayed in IST (Indian Standard Time) to the user
 */

/**
 * Convert a UTC datetime to IST (Indian Standard Time)
 * IST is UTC+5:30
 */
export function convertToIST(dateInput: Date | string | undefined): Date {
  if (!dateInput) return new Date();
  
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return new Date();
  
  // IST is UTC+5:30
  return new Date(date.getTime());
}

/**
 * Format a date to IST time string (HH:MM IST)
 * Input can be UTC datetime, output will show IST time
 */
export function formatTimeIST(dateInput: Date | string | undefined): string {
  if (!dateInput) return '-';
  
  const date = convertToIST(dateInput);
  if (isNaN(date.getTime())) return '-';
  
  // Format as HH:MM AM/PM IST using IST timezone
  const formatter = new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata'
  });
  
  const timeStr = formatter.format(date);
  return `${timeStr} IST`;
}

/**
 * Format a date to IST date string (MMM DD, YYYY)
 */
export function formatDateIST(dateInput: Date | string | undefined): string {
  if (!dateInput) return '-';
  
  const date = convertToIST(dateInput);
  if (isNaN(date.getTime())) return '-';
  
  return date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'Asia/Kolkata'
  });
}

/**
 * Format a date to full IST datetime string (MMM DD, YYYY HH:MM IST)
 */
export function formatDateTimeIST(dateInput: Date | string | undefined): string {
  if (!dateInput) return '-';
  
  const date = convertToIST(dateInput);
  if (isNaN(date.getTime())) return '-';
  
  const formatter = new Intl.DateTimeFormat('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata'
  });
  
  const dateTimeStr = formatter.format(date);
  return `${dateTimeStr} IST`;
}
