# Organization Settings

## Overview

Tenant configuration for white-label customization. Admins can set organization branding (logo, colors, domain), manage certificate templates, configure integrations (Zoom, Google Meet), and control feature flags for their organization.

## User Flows

- Upload organization logo and set primary brand color
- Configure custom domain (optional)
- Design and preview certificate template
- Connect Zoom or Google Meet for live sessions
- Toggle feature flags (e.g., placements module on/off)
- View organization billing/plan info (read-only or link to external)

## UI Requirements

- Settings page with grouped sections: Branding, Certificates, Integrations, Features
- Logo uploader with preview
- Color picker for brand color
- Certificate template editor with live preview and variable placeholders
- Integration cards showing connection status with connect/disconnect buttons
- Feature flag toggles with descriptions

## Files

- `types.ts` - TypeScript interfaces for all data types and component props
- `sample-data.json` - Sample data for development and testing
- `components/OrganizationSettings.tsx` - Main settings component
- `tests.md` - TDD test specifications
