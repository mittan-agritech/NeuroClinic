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
  
  // Format as HH:MM IST
  const hours = String(date.getUTCHours()).padStart(2, '0');
  const minutes = String(date.getUTCMinutes()).padStart(2, '0');
  return `${hours}:${minutes} IST`;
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
    hour12: false,
    timeZone: 'Asia/Kolkata'
  });
  
  const parts = formatter.formatToParts(date);
  let result = '';
  
  parts.forEach(part => {
    result += part.value;
  });
  
  return `${result.replace(',', '')} IST`;
}

/**
 * Get user's device timezone offset in hours
 */
export function getDeviceTimezoneOffset(): number {
  const now = new Date();
  return -now.getTimezoneOffset() / 60;
}

/**
 * Get display string for device timezone
 */
export function getDeviceTimezoneDisplay(): string {
  const offset = getDeviceTimezoneOffset();
  const sign = offset >= 0 ? '+' : '';
  const absOffset = Math.abs(offset);
  const hours = Math.floor(absOffset);
  const minutes = (absOffset - hours) * 60;
  
  return `UTC${sign}${hours}:${String(minutes).padStart(2, '0')}`;
}

/**
 * Get device timezone name/code
 */
export function getDeviceTimezoneName(): string {
  try {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return timeZone;
  } catch {
    return 'Unknown';
  }
}

/**
 * Format with both device time and IST for clarity
 */
export function formatTimeWithDeviceAndIST(dateInput: Date | string | undefined): string {
  if (!dateInput) return '-';
  
  const date = new Date(dateInput instanceof Date ? dateInput : dateInput);
  if (isNaN(date.getTime())) return '-';
  
  // Get device time
  const deviceFormatter = new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
  
  const deviceTime = deviceFormatter.format(date);
  const istTime = formatTimeIST(date);
  
  return `${deviceTime} (Device) / ${istTime}`;
}
