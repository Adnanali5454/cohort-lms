# Google Meet Integration Setup Guide

This guide will help you set up automatic Google Meet link generation and recording retrieval for your Cohort LMS platform.

## Features

✅ **Automatic Meeting Generation**: Sessions automatically get Google Meet links when created
✅ **Restricted Access**: Only invited learners and mentors can join meetings
✅ **Mentor Control**: Mentors are set as organizers with full meeting controls
✅ **Recording Retrieval**: Automatic fetching of session recordings from Google Drive
✅ **Recording Display**: Learners and mentors can view past session recordings

---

## Setup Steps

### 1. Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Note your project ID

### 2. Enable Required APIs

Enable these APIs for your project:

1. **Google Calendar API**
   - Go to "APIs & Services" → "Library"
   - Search for "Google Calendar API"
   - Click "Enable"

2. **Google Drive API**
   - Search for "Google Drive API"
   - Click "Enable"

### 3. Create a Service Account

1. Go to "IAM & Admin" → "Service Accounts"
2. Click "Create Service Account"
3. **Name**: `cohort-lms-meet-integration` (or any descriptive name)
4. **Description**: "Service account for Google Meet and recording management"
5. Click "Create and Continue"
6. **Role**: No specific role needed for now (we'll use domain-wide delegation)
7. Click "Done"

### 4. Create Service Account Key

1. Click on your newly created service account
2. Go to the "Keys" tab
3. Click "Add Key" → "Create new key"
4. Choose "JSON" format
5. Click "Create"
6. **Save the downloaded JSON file securely** - you'll need it in step 7

### 5. Enable Domain-Wide Delegation

⚠️ **Important**: This step requires Google Workspace (not available for regular Gmail accounts)

1. In the service account details, check the box **"Enable Google Workspace Domain-wide Delegation"**
2. **Product name for consent screen**: "Cohort LMS Meeting Integration"
3. Click "Save"
4. Note the **Client ID** shown - you'll need it for the next step

### 6. Authorize API Scopes in Google Workspace

You must be a Google Workspace **Super Admin** to perform this step:

1. Go to [Google Admin Console](https://admin.google.com/)
2. Navigate to **Security** → **Access and data control** → **API Controls**
3. Click **"Manage Domain Wide Delegation"**
4. Click **"Add new"**
5. **Client ID**: Enter the service account Client ID from step 5
6. **OAuth Scopes**: Enter these scopes (comma-separated):
   ```
   https://www.googleapis.com/auth/calendar,https://www.googleapis.com/auth/calendar.events,https://www.googleapis.com/auth/drive.readonly
   ```
7. Click **"Authorize"**

### 7. Configure Environment Variables

Open the JSON key file you downloaded in step 4 and extract these values:

```bash
# Add to your .env file:

GOOGLE_SERVICE_ACCOUNT_EMAIL="your-service-account@your-project.iam.gserviceaccount.com"

GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----
Your-Multi-Line-Private-Key-Here
-----END PRIVATE KEY-----"

# The email of a Google Workspace user that the service account will impersonate
# This should be an admin or designated meeting organizer email
GOOGLE_CALENDAR_DELEGATED_EMAIL="admin@yourdomain.com"
```

**Example from JSON file:**

If your downloaded JSON looks like this:
```json
{
  "type": "service_account",
  "project_id": "cohort-lms-123456",
  "private_key_id": "abc123...",
  "private_key": "-----BEGIN PRIVATE KEY-----\nMIIEvQIBA...\n-----END PRIVATE KEY-----\n",
  "client_email": "cohort-lms-meet@cohort-lms-123456.iam.gserviceaccount.com",
  ...
}
```

Your environment variables should be:
```bash
GOOGLE_SERVICE_ACCOUNT_EMAIL="cohort-lms-meet@cohort-lms-123456.iam.gserviceaccount.com"
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvQIBA...\n-----END PRIVATE KEY-----\n"
GOOGLE_CALENDAR_DELEGATED_EMAIL="admin@yourdomain.com"
```

**⚠️ Important Notes:**
- Keep the `\n` characters in the private key (they represent line breaks)
- Use double quotes around the entire private key
- The delegated email must be a Google Workspace user who has calendar access
- This user's calendar will be used to create events (they'll show up in their calendar)

### 8. Enable Google Meet Recording (Optional but Recommended)

To enable recording retrieval:

1. Go to [Google Admin Console](https://admin.google.com/)
2. Navigate to **Apps** → **Google Workspace** → **Google Meet**
3. Click on **Meet video settings**
4. Under **Recording**, enable:
   - ✅ Let people record their meetings
   - ✅ Save recordings to the meeting organizer's Drive
5. Click **Save**

**Note**: Recording requires a Google Workspace edition that supports Meet recording (Business Standard, Business Plus, Enterprise, or Education Plus)

---

## Testing the Integration

### 1. Verify Configuration

Create a simple test session to verify the integration works:

1. Log in as a **mentor** or **admin**
2. Navigate to the **Sessions** page
3. Click **"Create Session"**
4. Fill in the session details:
   - Title: "Test Google Meet Integration"
   - Select a cohort
   - Set a future date/time
   - **Don't manually add a meeting link** - let it auto-generate
5. Click **"Create Session"**
6. Check if a Google Meet link was automatically generated

### 2. Check the Meeting Link

The session should now have:
- ✅ A `meet.google.com/xxx-yyyy-zzz` link
- ✅ Only invited learners can join (restricted access)
- ✅ The mentor is set as the organizer

### 3. Test Recording Retrieval (After Session)

After conducting a test session with recording enabled:

1. Wait a few hours for Google to process the recording
2. View the completed session
3. The **Session Recordings** section should appear
4. Click **"Refresh"** to fetch recordings from Google Drive
5. Recordings should be listed with:
   - Recording name
   - Duration
   - File size
   - "Watch" button to view

---

## Usage

### For Mentors/Admins

**Creating Sessions:**
- Sessions automatically get Google Meet links when created
- No need to manually create meeting links
- Only invited learners (from selected cohorts) can join
- You have full organizer controls (muting, removing participants, etc.)

**Viewing Recordings:**
- After a session, go to the session detail page
- Recordings appear in the "Session Recordings" section
- Click "Refresh" to fetch the latest recordings
- Recordings are cached for 1 hour to reduce API calls

### For Learners

**Joining Sessions:**
- Access meeting links from the Sessions page
- You'll need to be signed into your enrolled Google account
- If you're not invited, you'll see an error when trying to join

**Viewing Recordings:**
- Past session recordings are available on the session detail page
- Click "Watch" to view in Google Drive
- Recordings open in a new tab

---

## Troubleshooting

### "Google Meet integration not configured"

**Solution**: Ensure all three environment variables are set correctly:
```bash
GOOGLE_SERVICE_ACCOUNT_EMAIL
GOOGLE_PRIVATE_KEY
GOOGLE_CALENDAR_DELEGATED_EMAIL
```

Restart your development server after adding these.

---

### "Failed to create Google Meet event"

**Possible causes:**

1. **Domain-wide delegation not authorized**
   - Verify step 6 was completed correctly
   - Double-check the OAuth scopes are exactly as specified
   - Make sure the Client ID matches your service account

2. **Delegated email doesn't exist**
   - Ensure `GOOGLE_CALENDAR_DELEGATED_EMAIL` is a valid Google Workspace user
   - The user must have an active account

3. **API not enabled**
   - Verify Google Calendar API is enabled in your project
   - Check the Google Cloud Console → APIs & Services → Enabled APIs

---

### "No recordings found"

**Possible causes:**

1. **Recording wasn't enabled during the session**
   - Mentor must manually start recording during the meeting
   - Click the record button in Google Meet

2. **Recordings take time to process**
   - Google typically takes 1-4 hours to process recordings
   - Try the "Refresh" button later

3. **Recording permission not enabled**
   - Verify step 8 (Enable Google Meet Recording) was completed
   - Check your Google Workspace edition supports recording

4. **Recording is in a different account's Drive**
   - Recordings are saved to the meeting organizer's Drive
   - Ensure you're checking the correct Google account

---

### "Only invited guests can join this meeting"

**This is expected behavior!**

Meetings are restricted to invited participants only. Users trying to join must:
- Be listed as an attendee (enrolled learners or manual invitees)
- Be signed into the Google account that received the invitation
- Have received the calendar invitation (if notifications were enabled)

---

## Security Best Practices

1. **Keep service account keys secure**
   - Never commit `.env` files to git
   - Store keys in secure secret management systems in production
   - Rotate keys periodically

2. **Limit delegated user permissions**
   - Use a dedicated service account for meeting management
   - Don't use a super admin account as the delegated user

3. **Monitor API usage**
   - Check Google Cloud Console for API quotas
   - Set up billing alerts

4. **Audit access logs**
   - Review Google Workspace audit logs for meeting activity
   - Monitor for unauthorized access attempts

---

## Cost Information

- **Google Calendar API**: Free (100,000 requests/day)
- **Google Drive API**: Free (1 billion queries/day for files.list)
- **Google Meet**: Included with Google Workspace subscription
- **Recording**: Requires Google Workspace edition with recording support

---

## Architecture Overview

### How It Works

1. **Session Creation**:
   ```
   User creates session → API checks if Google Meet is configured →
   Fetches all learners from cohorts → Creates Google Calendar event with Meet link →
   Sets mentor as organizer, learners as attendees → Stores meeting metadata in database
   ```

2. **Recording Retrieval**:
   ```
   User views completed session → API searches Google Drive for "Meet Recordings" folder →
   Filters by meeting title and date → Returns recording metadata →
   Caches results for 1 hour → Displays in UI
   ```

3. **Access Control**:
   - Google Meet enforces invitation-only access
   - Only invited email addresses can join
   - Mentor has full organizer permissions
   - Learners have standard attendee permissions

---

## API Endpoints

### `POST /api/sessions`
Creates a new session with auto-generated Google Meet link (if configured).

### `GET /api/sessions/[id]/recordings`
Fetches recordings for a session from Google Drive (cached for 1 hour).

### `POST /api/sessions/[id]/recordings`
Force refresh recordings (bypasses cache).

---

## Database Schema

New fields added to `LiveSession` model:

```prisma
model LiveSession {
  // ... existing fields ...

  googleEventId         String?      // Calendar event ID
  googleMeetId          String?      // Meet conference ID
  googleOrganizerEmail  String?      // Email used to create event
  recordingMetadata     Json?        // Cached recording info
  recordingsFetched     Boolean      @default(false)
  recordingsFetchedAt   DateTime?    // Last fetch timestamp
}
```

---

## Support

If you encounter issues not covered in this guide:

1. Check the application logs for detailed error messages
2. Verify all setup steps were completed correctly
3. Test with a simple session first
4. Review Google Cloud Console for API errors

For Google Workspace-specific issues, contact your Workspace administrator.
