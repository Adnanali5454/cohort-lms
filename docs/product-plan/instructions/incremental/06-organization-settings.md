# Milestone 6: Organization Settings

## Overview
Tenant configuration for white-label customization including branding, certificates, integrations, features, and billing.

## Specification

### Sections
Vertical list of setting groups:
1. **Branding** - Logo, colors, custom domain
2. **Certificates** - Template editor with preview
3. **Integrations** - External service connections
4. **Features** - Toggle switches for modules
5. **Billing** - Plan info and upgrade

### Branding Section
- Logo uploader with preview (80x80 container)
- Upload button + Remove link
- Color pickers for primary and secondary colors
- Custom domain input with CNAME instructions

### Certificates Section
- Live preview of certificate template
- Shows title, subtitle, sample name, body text, signature
- Uses template colors (backgroundColor, textColor, accentColor)
- "Customize Template" button

### Integrations Section
- Card for each integration (Zoom, Google Meet, Google Drive, Slack)
- Shows: Icon, name, description, connection status
- Connected: Green badge, Disconnect button, account email
- Disconnected: Connect button

### Features Section
- Grouped by category (Modules, Feedback)
- Each feature: Name, description, toggle switch
- Toggle styling: Track changes color based on state

### Billing Section
- Plan name with status badge
- Price per billing cycle
- Usage: Learners (current/limit), Mentors (current/limit)
- Next billing date
- Upgrade Plan and Manage Billing buttons

## Components

### OrganizationSettings
Main settings page.

Key props:
- `organization`: Org name, slug
- `branding`: Logo, colors, domain
- `certificateTemplate`: Template settings
- `integrations`: Available integrations with status
- `featureFlags`: Feature toggles
- `billing`: Plan and usage info

Callbacks for all update actions.

### SettingsSection
Container for grouped settings.

```tsx
interface SettingsSectionProps {
  title: string
  description: string
  icon: React.ElementType
  children: React.ReactNode
}
```

### IntegrationCard
Integration status and actions.

Shows connection status, description, and connect/disconnect button.

### FeatureToggle
Toggle switch with label and description.

Custom toggle styling:
- Off: `bg-stone-200 dark:bg-stone-700`
- On: `bg-neutral-900 dark:bg-neutral-100`
- Thumb: Slides left/right

## Styling Notes

- Settings sections: Cards with header border
- Logo placeholder: Dashed border, shows first letter
- Color inputs: Side-by-side color picker and text input
- Certificate preview: Uses inline styles from template
- Integration icons: Placeholder with first letter (or actual icons)
- Toggle animation: `transition-transform`

## Reference Implementation

See `sections/organization-settings/components/` for complete code.

## Sample Data

Use `sections/organization-settings/sample-data.json` for development.

## Acceptance Criteria

See `sections/organization-settings/tests.md` for full test specifications.

Key tests:
- [ ] Logo upload triggers file picker
- [ ] Color pickers sync with text inputs
- [ ] Certificate preview updates with template colors
- [ ] Integrations show correct status
- [ ] Feature toggles switch correctly
- [ ] Billing shows current usage
- [ ] All sections have proper icons
