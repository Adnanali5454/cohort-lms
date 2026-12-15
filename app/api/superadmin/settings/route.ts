import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'
import { logAudit, AUDIT_ACTIONS, ENTITY_TYPES } from '@/app/lib/audit'

export async function GET() {
  return withApiHandler(async () => {
    await requireRole(['super_admin'])

    // Get all platform settings
    const settings = await prisma.platformSetting.findMany({
      orderBy: { category: 'asc' },
    })

    // Group settings by category
    const groupedSettings = settings.reduce(
      (acc, setting) => {
        const category = setting.category || 'general'
        if (!acc[category]) {
          acc[category] = []
        }
        acc[category].push({
          id: setting.id,
          key: setting.key,
          value: setting.value,
          description: setting.description,
        })
        return acc
      },
      {} as Record<string, any[]>
    )

    // Add default settings if not present
    const defaultSettings = {
      general: [
        {
          key: 'platform_name',
          value: 'LMS Platform',
          description: 'The name of the platform',
        },
        {
          key: 'support_email',
          value: 'support@example.com',
          description: 'Support email address',
        },
        {
          key: 'max_file_upload_size',
          value: 10,
          description: 'Maximum file upload size in MB',
        },
      ],
      security: [
        {
          key: 'session_timeout',
          value: 60,
          description: 'Session timeout in minutes',
        },
        {
          key: 'password_min_length',
          value: 8,
          description: 'Minimum password length',
        },
        {
          key: 'require_2fa_for_admins',
          value: false,
          description: 'Require 2FA for admin users',
        },
      ],
      notifications: [
        {
          key: 'email_notifications_enabled',
          value: true,
          description: 'Enable email notifications',
        },
        {
          key: 'digest_frequency',
          value: 'daily',
          description: 'Digest email frequency (daily/weekly)',
        },
      ],
      limits: [
        {
          key: 'max_users_per_org',
          value: 1000,
          description: 'Maximum users per organization',
        },
        {
          key: 'max_courses_per_org',
          value: 100,
          description: 'Maximum courses per organization',
        },
        {
          key: 'max_storage_per_org_gb',
          value: 50,
          description: 'Maximum storage per organization in GB',
        },
      ],
    }

    // Merge defaults with actual settings
    const mergedSettings: Record<string, any[]> = {}
    for (const [category, defaults] of Object.entries(defaultSettings)) {
      mergedSettings[category] = defaults.map((defaultSetting) => {
        const existing = groupedSettings[category]?.find(
          (s) => s.key === defaultSetting.key
        )
        return existing || defaultSetting
      })
    }

    // Add any custom settings that aren't in defaults
    for (const [category, items] of Object.entries(groupedSettings)) {
      if (!mergedSettings[category]) {
        mergedSettings[category] = items
      } else {
        const defaultKeys = defaultSettings[category as keyof typeof defaultSettings]?.map(
          (s) => s.key
        ) || []
        const customItems = items.filter((s) => !defaultKeys.includes(s.key))
        mergedSettings[category].push(...customItems)
      }
    }

    return successResponse({ settings: mergedSettings })
  })
}

export async function PATCH(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['super_admin'])

    const body = await request.json()
    const { key, value, category, description } = body

    if (!key) {
      return errorResponse('Setting key is required', 400)
    }

    // Upsert the setting
    const setting = await prisma.platformSetting.upsert({
      where: { key },
      update: {
        value,
        ...(description && { description }),
        ...(category && { category }),
        updatedBy: session.user.id,
      },
      create: {
        key,
        value,
        category: category || 'general',
        description,
        updatedBy: session.user.id,
      },
    })

    await logAudit({
      userId: session.user.id,
      action: AUDIT_ACTIONS.SETTINGS_UPDATED,
      entityType: ENTITY_TYPES.SETTINGS,
      entityId: setting.id,
      description: `Updated platform setting: ${key}`,
      metadata: { key, value },
    })

    return successResponse(setting)
  })
}
