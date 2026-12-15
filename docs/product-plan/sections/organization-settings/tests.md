# Organization Settings - Test Specifications

## Unit Tests

### SettingsSection Component
- [ ] Renders section title
- [ ] Renders section description
- [ ] Renders icon correctly
- [ ] Renders children content
- [ ] Has proper border and background styling

### IntegrationCard Component
- [ ] Displays integration name
- [ ] Displays integration description
- [ ] Shows first letter as placeholder icon
- [ ] Connected status shows green badge with checkmark
- [ ] Disconnected status shows no badge
- [ ] Shows "Connect" button when disconnected
- [ ] Shows "Disconnect" button when connected
- [ ] Shows account email when connected and available
- [ ] Triggers onConnect when Connect clicked
- [ ] Triggers onDisconnect when Disconnect clicked

### FeatureToggle Component
- [ ] Displays feature name
- [ ] Displays feature description
- [ ] Toggle is ON state when enabled
- [ ] Toggle is OFF state when disabled
- [ ] Toggle knob position changes based on enabled state
- [ ] Triggers onToggle with new state when clicked

### OrganizationSettings Component (Header)
- [ ] Renders page title "Organization Settings"
- [ ] Shows organization name in subtitle
- [ ] Renders all settings sections

### OrganizationSettings Component (Branding Section)
- [ ] Displays branding section with Palette icon
- [ ] Shows logo upload area
- [ ] Displays organization initial when no logo
- [ ] Displays logo image when logoUrl exists
- [ ] "Upload Logo" button triggers file picker
- [ ] onUploadLogo called when file selected
- [ ] "Remove" link visible when logo exists
- [ ] onRemoveLogo called when Remove clicked
- [ ] Primary color picker updates value
- [ ] Secondary color picker updates value
- [ ] Text input syncs with color picker
- [ ] onUpdateColors called with both colors
- [ ] Custom domain input displays current value
- [ ] Custom domain placeholder shows example
- [ ] onUpdateDomain called on input change
- [ ] CNAME instructions displayed

### OrganizationSettings Component (Certificates Section)
- [ ] Displays certificates section with Award icon
- [ ] Certificate preview has correct aspect ratio
- [ ] Preview shows template title
- [ ] Preview shows template subtitle
- [ ] Preview shows sample learner name
- [ ] Preview shows body text with placeholders replaced
- [ ] Preview shows signature name and title
- [ ] Preview uses template colors
- [ ] "Customize Template" button visible
- [ ] onPreviewCertificate called when button clicked

### OrganizationSettings Component (Integrations Section)
- [ ] Displays integrations section with Plug icon
- [ ] Renders all integration cards
- [ ] Each integration shows correct connection status
- [ ] onConnectIntegration called with integration ID
- [ ] onDisconnectIntegration called with integration ID

### OrganizationSettings Component (Features Section)
- [ ] Displays features section with ToggleLeft icon
- [ ] Shows "Modules" category heading
- [ ] Shows "Feedback" category heading
- [ ] Renders module feature toggles
- [ ] Renders feedback feature toggles
- [ ] onToggleFeature called with feature ID and new state

### OrganizationSettings Component (Billing Section)
- [ ] Displays billing section with CreditCard icon
- [ ] Shows current plan name
- [ ] Shows plan status badge
- [ ] Shows monthly price with correct format
- [ ] Shows current/limit for learners
- [ ] Shows current/limit for mentors
- [ ] Shows next billing date formatted
- [ ] "Upgrade Plan" button visible
- [ ] onUpgradePlan called when clicked
- [ ] "Manage Billing" button visible
- [ ] onManageBilling called when clicked

## Integration Tests

### User Flow: Upload Logo
1. [ ] Click "Upload Logo" button
2. [ ] File picker opens
3. [ ] Select image file
4. [ ] onUploadLogo called with file
5. [ ] Logo preview updates (assuming callback updates state)

### User Flow: Update Brand Colors
1. [ ] Click primary color picker
2. [ ] Select new color
3. [ ] onUpdateColors called with new primary and existing secondary
4. [ ] Text input updates to show new hex value

### User Flow: Configure Custom Domain
1. [ ] Type domain in input field
2. [ ] onUpdateDomain called with new value
3. [ ] Clear field
4. [ ] onUpdateDomain called with null

### User Flow: Connect Integration
1. [ ] Find disconnected integration
2. [ ] Click "Connect" button
3. [ ] onConnectIntegration called with integration ID

### User Flow: Disconnect Integration
1. [ ] Find connected integration
2. [ ] Click "Disconnect" button
3. [ ] onDisconnectIntegration called with integration ID

### User Flow: Toggle Feature
1. [ ] Find enabled feature
2. [ ] Click toggle
3. [ ] onToggleFeature called with feature ID and false
4. [ ] Find disabled feature
5. [ ] Click toggle
6. [ ] onToggleFeature called with feature ID and true

### User Flow: Upgrade Plan
1. [ ] Scroll to Billing section
2. [ ] Click "Upgrade Plan" button
3. [ ] onUpgradePlan callback triggered

## Accessibility Tests

- [ ] All form inputs have accessible labels
- [ ] Color inputs are keyboard accessible
- [ ] Toggle switches have accessible roles
- [ ] Section headings use proper hierarchy
- [ ] Focus visible on all interactive elements
- [ ] Images have alt text

## Responsive Tests

- [ ] Color pickers stack on mobile
- [ ] Integration cards stack content on mobile
- [ ] Billing section buttons stack on mobile
- [ ] Certificate preview maintains aspect ratio
- [ ] Logo upload area maintains layout

## Edge Cases

- [ ] Long organization name truncates properly
- [ ] Missing logo shows fallback initial
- [ ] Empty integrations list shows empty state
- [ ] Empty feature flags show empty state
- [ ] Invalid color hex is handled gracefully
