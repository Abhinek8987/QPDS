// Date & Time Handling System
// Consistent formatting and timezone handling across the application

// import { format, parseISO, formatDistanceToNow } from 'date-fns'

class DateTimeUtils {
  constructor() {
    // Standard formats
    this.formats = {
      display: 'dd MMM yyyy, HH:mm aa',        // 07 Nov 2025, 04:30 PM
      displayShort: 'dd MMM yyyy',             // 07 Nov 2025
      displayTime: 'HH:mm aa',                 // 04:30 PM
      iso: "yyyy-MM-dd'T'HH:mm:ss.SSSxxx",     // ISO 8601 format
      database: "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'" // UTC format for database
    }
    
    // User preferences (can be loaded from profile)
    this.userPreferences = {
      dateFormat: 'DD/MM/YYYY', // Can be MM/DD/YYYY, DD/MM/YYYY, YYYY-MM-DD
      timeFormat: '12h',        // 12h or 24h
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
    }
  }

  // Convert UTC timestamp to local time and format for display
  formatForDisplay(utcTimestamp, formatType = 'display') {
    if (!utcTimestamp) {
      return 'Date unavailable'
    }
    
    try {
      // Parse the UTC timestamp
      const date = typeof utcTimestamp === 'string' ? new Date(utcTimestamp) : new Date(utcTimestamp)
      
      // Check if date is valid
      if (isNaN(date.getTime())) {
        return 'Invalid date'
      }
      
      // Format according to type
      switch (formatType) {
        case 'display':
          return this.formatDate(date, 'display')
        case 'short':
          return this.formatDate(date, 'short')
        case 'time':
          return this.formatDate(date, 'time')
        case 'relative':
          return this.formatRelativeTime(date)
        default:
          return this.formatDate(date, 'display')
      }
    } catch (error) {
      console.error('Date formatting error:', error)
      return 'Date error'
    }
  }

  // Simple date formatting without date-fns
  formatDate(date, type) {
    const options = {
      display: {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      },
      short: {
        year: 'numeric',
        month: 'short',
        day: '2-digit'
      },
      time: {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }
    }
    
    return new Intl.DateTimeFormat('en-US', options[type] || options.display).format(date)
  }

  // Format relative time (e.g., "2 hours ago", "just now")
  formatRelativeTime(date) {
    if (!date) return 'Date unavailable'
    
    try {
      const parsedDate = typeof date === 'string' ? new Date(date) : new Date(date)
      
      if (isNaN(parsedDate.getTime())) {
        return 'Invalid date'
      }
      
      const now = new Date()
      const diffInMinutes = Math.floor((now - parsedDate) / (1000 * 60))
      
      if (diffInMinutes < 1) {
        return 'just now'
      } else if (diffInMinutes < 60) {
        return `${diffInMinutes} minute${diffInMinutes > 1 ? 's' : ''} ago`
      } else if (diffInMinutes < 1440) {
        const hours = Math.floor(diffInMinutes / 60)
        return `${hours} hour${hours > 1 ? 's' : ''} ago`
      } else {
        const days = Math.floor(diffInMinutes / 1440)
        return `${days} day${days > 1 ? 's' : ''} ago`
      }
    } catch (error) {
      console.error('Relative time formatting error:', error)
      return 'Time error'
    }
  }

  // Get current timestamp in UTC format for database storage
  getCurrentUTC() {
    return new Date().toISOString()
  }

  // Convert local date input to UTC for database storage
  convertToUTC(localDate) {
    if (!localDate) return null
    
    try {
      const date = typeof localDate === 'string' ? new Date(localDate) : localDate
      return date.toISOString()
    } catch (error) {
      console.error('UTC conversion error:', error)
      return null
    }
  }

  // Validate date input
  isValidDate(date) {
    if (!date) return false
    
    try {
      const parsedDate = typeof date === 'string' ? new Date(date) : date
      return !isNaN(parsedDate.getTime())
    } catch (error) {
      return false
    }
  }

  // Format date for different locales (future enhancement)
  formatForLocale(date, locale = 'en-US') {
    if (!this.isValidDate(date)) return 'Invalid date'
    
    try {
      const parsedDate = typeof date === 'string' ? new Date(date) : new Date(date)
      
      return new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: this.userPreferences.timeFormat === '12h'
      }).format(parsedDate)
    } catch (error) {
      console.error('Locale formatting error:', error)
      return 'Date error'
    }
  }
}  // 
Update user preferences
  updatePreferences(preferences) {
    this.userPreferences = { ...this.userPreferences, ...preferences }
  }

  // Get formatted date for form inputs
  formatForInput(date, type = 'datetime-local') {
    if (!this.isValidDate(date)) return ''
    
    try {
      const parsedDate = typeof date === 'string' ? new Date(date) : new Date(date)
      
      switch (type) {
        case 'date':
          return parsedDate.toISOString().split('T')[0]
        case 'time':
          return parsedDate.toTimeString().slice(0, 5)
        case 'datetime-local':
          return parsedDate.toISOString().slice(0, 16)
        default:
          return parsedDate.toISOString().slice(0, 16)
      }
    } catch (error) {
      console.error('Input formatting error:', error)
      return ''
    }
  }

  // Handle timezone conversion for different users
  convertToUserTimezone(utcDate, userTimezone = null) {
    if (!this.isValidDate(utcDate)) return null
    
    const timezone = userTimezone || this.userPreferences.timezone
    
    try {
      const date = typeof utcDate === 'string' ? new Date(utcDate) : new Date(utcDate)
      
      // Use Intl.DateTimeFormat for timezone conversion
      const formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      })
      
      return formatter.format(date)
    } catch (error) {
      console.error('Timezone conversion error:', error)
      return null
    }
  }

  // Batch format multiple dates (for lists and tables)
  formatMultipleDates(dates, formatType = 'display') {
    if (!Array.isArray(dates)) return []
    
    return dates.map(date => ({
      original: date,
      formatted: this.formatForDisplay(date, formatType),
      relative: this.formatRelativeTime(date)
    }))
  }

  // Get time ago with smart formatting
  getTimeAgo(date) {
    if (!this.isValidDate(date)) return 'Unknown time'
    
    try {
      const parsedDate = typeof date === 'string' ? new Date(date) : new Date(date)
      const now = new Date()
      const diffInSeconds = Math.floor((now - parsedDate) / 1000)
      
      if (diffInSeconds < 60) {
        return 'just now'
      } else if (diffInSeconds < 3600) {
        const minutes = Math.floor(diffInSeconds / 60)
        return `${minutes} minute${minutes > 1 ? 's' : ''} ago`
      } else if (diffInSeconds < 86400) {
        const hours = Math.floor(diffInSeconds / 3600)
        return `${hours} hour${hours > 1 ? 's' : ''} ago`
      } else if (diffInSeconds < 604800) {
        const days = Math.floor(diffInSeconds / 86400)
        return `${days} day${days > 1 ? 's' : ''} ago`
      } else {
        return this.formatForDisplay(parsedDate, 'short')
      }
    } catch (error) {
      console.error('Time ago calculation error:', error)
      return 'Time error'
    }
  }
}

// Export singleton instance
export default new DateTimeUtils()