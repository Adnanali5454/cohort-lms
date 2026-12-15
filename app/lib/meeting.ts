/**
 * Meeting link utilities for Google Meet, Zoom, and custom providers
 */

export type MeetingProvider = 'google_meet' | 'zoom' | 'zoho' | 'custom'

export interface MeetingConfig {
    provider: MeetingProvider
    link?: string
}

/**
 * Get the URL to create a new meeting on the selected provider
 */
export function getCreateMeetingUrl(provider: MeetingProvider): string {
    switch (provider) {
        case 'google_meet':
            return 'https://meet.google.com/new'
        case 'zoom':
            return 'https://zoom.us/meeting/schedule'
        case 'zoho':
            return 'https://meeting.zoho.com'
        default:
            return ''
    }
}

/**
 * Get human-readable provider name
 */
export function getProviderName(provider: MeetingProvider): string {
    switch (provider) {
        case 'google_meet':
            return 'Google Meet'
        case 'zoom':
            return 'Zoom'
        case 'zoho':
            return 'Zoho Meeting'
        case 'custom':
            return 'Custom Link'
    }
}

/**
 * Get the icon/color for each provider
 */
export function getProviderStyle(provider: MeetingProvider) {
    switch (provider) {
        case 'google_meet':
            return { color: '#00897B', bgColor: '#E0F2F1', label: 'Google Meet' }
        case 'zoom':
            return { color: '#2D8CFF', bgColor: '#E3F2FD', label: 'Zoom' }
        case 'zoho':
            return { color: '#E2232A', bgColor: '#FEE2E2', label: 'Zoho Meeting' }
        case 'custom':
            return { color: '#6366f1', bgColor: '#EEF2FF', label: 'Custom' }
    }
}

/**
 * Detect the meeting provider from a URL
 */
export function detectProvider(url: string): MeetingProvider {
    if (!url) return 'custom'
    const lower = url.toLowerCase()
    if (lower.includes('meet.google.com') || lower.includes('meet.google')) {
        return 'google_meet'
    }
    if (lower.includes('zoom.us') || lower.includes('zoom.com')) {
        return 'zoom'
    }
    if (lower.includes('meeting.zoho.com') || lower.includes('meeting.zoho.in') || lower.includes('zohomeeting')) {
        return 'zoho'
    }
    return 'custom'
}

/**
 * Validate that a string is a valid meeting URL
 */
export function isValidMeetingUrl(url: string): boolean {
    try {
        new URL(url)
        return true
    } catch {
        return false
    }
}

/**
 * Format a meeting link for display (truncate if too long)
 */
export function formatMeetingLink(url: string, maxLength = 40): string {
    if (!url) return ''
    try {
        const parsed = new URL(url)
        const display = `${parsed.hostname}${parsed.pathname}`
        return display.length > maxLength
            ? display.substring(0, maxLength) + '...'
            : display
    } catch {
        return url.length > maxLength ? url.substring(0, maxLength) + '...' : url
    }
}
