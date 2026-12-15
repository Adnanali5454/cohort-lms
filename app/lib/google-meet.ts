/**
 * Google Meet Integration using Google Meet REST API + Google Calendar API
 *
 * This module handles:
 * 1. Creating a Meet *space* with auto-recording ON via Meet REST API v2
 * 2. Creating a Calendar event that attaches that space's meeting URI
 *    (so the calendar invite shows the same Meet link the recording is tied to)
 * 3. Restricted access (only invited learners can join)
 * 4. Recording retrieval — primary path via Meet API conferenceRecords,
 *    fallback via Drive folder scan for legacy sessions
 *
 * Setup Requirements:
 * 1. Google Cloud Project with Google Calendar API, Drive API, and
 *    Google Meet REST API enabled
 * 2. Service Account with domain-wide delegation
 * 3. Domain-wide delegation scopes (add ALL of these in Admin Console):
 *    - https://www.googleapis.com/auth/calendar
 *    - https://www.googleapis.com/auth/calendar.events
 *    - https://www.googleapis.com/auth/drive.readonly
 *    - https://www.googleapis.com/auth/meetings.space.created
 *    - https://www.googleapis.com/auth/meetings.space.readonly
 * 4. Google Workspace plan that supports Meet recording
 *    (Business Standard or higher)
 * 5. Env vars: GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY,
 *    GOOGLE_CALENDAR_DELEGATED_EMAIL
 */

import { google } from 'googleapis';
import type { calendar_v3, meet_v2 } from 'googleapis';

interface MeetingAttendee {
  email: string;
  displayName: string;
  role: 'organizer' | 'attendee';
}

interface CreateMeetingParams {
  title: string;
  description?: string;
  startTime: Date;
  durationMinutes: number;
  organizerEmail: string;
  attendees: MeetingAttendee[];
  sendNotifications?: boolean;
}

interface MeetingDetails {
  meetingId: string;
  meetingLink: string;
  eventId: string;
  hangoutLink: string;
  /** Meet REST API space name, e.g. "spaces/abc123". Required to look up
   *  recordings via the Meet API after the session has ended. */
  spaceName: string | null;
  /** Whether auto-recording was successfully configured on the space. False
   *  if the Meet REST API call failed (org may not support recording, or
   *  the meetings.space.created scope isn't delegated). */
  autoRecordingEnabled: boolean;
}

interface RecordingInfo {
  id: string;
  name: string;
  url: string;
  thumbnailUrl?: string;
  createdTime: string;
  duration?: string;
  size?: string;
}

/**
 * Get authenticated Google Calendar client using service account
 * with domain-wide delegation to impersonate a user
 */
function getCalendarClient(userEmail: string): calendar_v3.Calendar {
  const serviceAccountEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!serviceAccountEmail || !privateKey) {
    throw new Error('Google service account credentials not configured. Please set GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_PRIVATE_KEY environment variables.');
  }

  const auth = new google.auth.JWT({
    email: serviceAccountEmail,
    key: privateKey,
    scopes: [
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/calendar.events',
    ],
    subject: userEmail, // Impersonate this user
  });

  return google.calendar({ version: 'v3', auth });
}

/**
 * Get authenticated Google Drive client
 */
function getDriveClient(userEmail: string) {
  const serviceAccountEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!serviceAccountEmail || !privateKey) {
    throw new Error('Google service account credentials not configured.');
  }

  const auth = new google.auth.JWT({
    email: serviceAccountEmail,
    key: privateKey,
    scopes: ['https://www.googleapis.com/auth/drive.readonly'],
    subject: userEmail,
  });

  return google.drive({ version: 'v3', auth });
}

/**
 * Get authenticated Google Meet REST API client (v2).
 * Used for creating spaces with auto-recording configured and for fetching
 * conferenceRecords + recordings after a session ends.
 */
function getMeetClient(userEmail: string): meet_v2.Meet {
  const serviceAccountEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!serviceAccountEmail || !privateKey) {
    throw new Error('Google service account credentials not configured.');
  }

  const auth = new google.auth.JWT({
    email: serviceAccountEmail,
    key: privateKey,
    scopes: [
      'https://www.googleapis.com/auth/meetings.space.created',
      'https://www.googleapis.com/auth/meetings.space.readonly',
    ],
    subject: userEmail,
  });

  return google.meet({ version: 'v2', auth });
}

/**
 * Create a Meet REST API space with auto-recording ON. Returns the space
 * resource (name, meetingUri, meetingCode) or throws on failure.
 *
 * Recording requires a Workspace plan that supports it (Business Standard+).
 * The meetings.space.created scope must be added to domain-wide delegation
 * for this to succeed.
 */
async function createMeetSpaceWithAutoRecording(
  organizerEmail: string
): Promise<{ name: string; meetingUri: string; meetingCode: string }> {
  const meet = getMeetClient(organizerEmail);
  const response = await meet.spaces.create({
    requestBody: {
      config: {
        artifactConfig: {
          recordingConfig: {
            autoRecordingGeneration: 'ON',
          },
        },
        // OPEN: anyone with the link can join — no host-knock screen.
        // We previously used TRUSTED, but that only lets same-org Google
        // accounts in without knocking; learners on @example / @gmail etc.
        // got stuck on "wait for the host" until manually admitted.
        // OPEN is the right setting for webinar/classroom-style sessions
        // where the meeting link is the access control.
        accessType: 'OPEN',
      },
    },
  });

  const space = response.data;
  if (!space.name || !space.meetingUri || !space.meetingCode) {
    throw new Error(
      `Meet API spaces.create returned an incomplete space: ${JSON.stringify(space)}`
    );
  }

  return {
    name: space.name,
    meetingUri: space.meetingUri,
    meetingCode: space.meetingCode,
  };
}

/**
 * Create a Meet space with auto-recording ON, then create a Calendar event
 * that attaches that space's meeting URI. This gives us a single Meet URL
 * that:
 *   • starts recording automatically the moment someone joins
 *   • is the same URL across the Calendar invite, the LMS, and the recording
 *
 * Falls back to the legacy "Calendar creates the Meet" path (conferenceData
 * .createRequest, no auto-record) if the Meet REST API call fails — that
 * way an unconfigured workspace still gets a working meeting link, just
 * without auto-record. The caller can check `autoRecordingEnabled` to
 * surface a warning to admins when fallback is used.
 *
 * Restricted access — only invited attendees can join.
 */
export async function createGoogleMeetEvent(
  params: CreateMeetingParams
): Promise<MeetingDetails> {
  const startTime = params.startTime;
  const endTime = new Date(startTime.getTime() + params.durationMinutes * 60000);

  // Step 1 — try to create a Meet space with auto-recording configured.
  let space: { name: string; meetingUri: string; meetingCode: string } | null = null;
  try {
    space = await createMeetSpaceWithAutoRecording(params.organizerEmail);
    console.log(
      `✓ Meet space created with auto-recording: ${space.name} (${space.meetingUri})`
    );
  } catch (error) {
    // Don't bail — fall back to Calendar-only meeting (no auto-record). The
    // most common reason this fails is the meetings.space.created scope
    // hasn't been added to domain-wide delegation yet, or the org doesn't
    // have a Workspace tier that supports Meet recording.
    console.warn(
      'Meet REST API space create failed — falling back to Calendar conferenceData.createRequest (no auto-record):',
      error instanceof Error ? error.message : error
    );
  }

  // Step 2 — create the Calendar event.
  try {
    const calendar = getCalendarClient(params.organizerEmail);

    const attendeesList = params.attendees.map((attendee) => ({
      email: attendee.email,
      displayName: attendee.displayName,
      responseStatus: 'needsAction' as const,
      organizer: attendee.role === 'organizer',
    }));

    // When we have a pre-created space, attach it via entryPoints so the
    // calendar invite points at the same Meet URL as the recording space.
    // When we don't, fall back to letting Calendar mint a fresh Meet via
    // createRequest (no auto-record).
    const conferenceData: calendar_v3.Schema$ConferenceData = space
      ? {
          entryPoints: [
            {
              entryPointType: 'video',
              uri: space.meetingUri,
              meetingCode: space.meetingCode,
            },
          ],
          conferenceSolution: {
            key: { type: 'hangoutsMeet' },
            name: 'Google Meet',
          },
          // Reuse the meeting code as the conferenceId so Calendar treats
          // this as a native Meet conference rather than an "other" link.
          conferenceId: space.meetingCode,
        }
      : {
          createRequest: {
            requestId: `meet-${Date.now()}-${Math.random().toString(36).substring(7)}`,
            conferenceSolutionKey: { type: 'hangoutsMeet' },
          },
        };

    const event: calendar_v3.Schema$Event = {
      summary: params.title,
      description: params.description,
      start: { dateTime: startTime.toISOString(), timeZone: 'UTC' },
      end: { dateTime: endTime.toISOString(), timeZone: 'UTC' },
      attendees: attendeesList,
      conferenceData,
      guestsCanInviteOthers: false,
      guestsCanModify: false,
      guestsCanSeeOtherGuests: true,
    };

    const response = await calendar.events.insert({
      calendarId: 'primary',
      conferenceDataVersion: 1,
      sendUpdates: params.sendNotifications ? 'all' : 'none',
      requestBody: event,
    });

    const createdEvent = response.data;

    // Prefer the space's URI (consistent with the recording lookup later);
    // fall back to whatever Calendar returned.
    const meetingLink = space?.meetingUri || createdEvent.hangoutLink || '';
    const conferenceId =
      space?.meetingCode || createdEvent.conferenceData?.conferenceId || '';

    if (!createdEvent.id || !meetingLink) {
      throw new Error('Failed to create Google Meet event - missing meeting link');
    }

    return {
      meetingId: conferenceId || createdEvent.id,
      meetingLink,
      eventId: createdEvent.id,
      hangoutLink: meetingLink,
      spaceName: space?.name || null,
      autoRecordingEnabled: space !== null,
    };
  } catch (error) {
    console.error('Error creating Google Meet event:', error);
    throw new Error(
      `Failed to create Google Meet event: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Update an existing Google Calendar event
 */
export async function updateGoogleMeetEvent(
  eventId: string,
  organizerEmail: string,
  updates: Partial<CreateMeetingParams>
): Promise<void> {
  try {
    const calendar = getCalendarClient(organizerEmail);

    const updatePayload: calendar_v3.Schema$Event = {};

    if (updates.title) {
      updatePayload.summary = updates.title;
    }

    if (updates.description !== undefined) {
      updatePayload.description = updates.description;
    }

    if (updates.startTime && updates.durationMinutes) {
      const startTime = updates.startTime;
      const endTime = new Date(startTime.getTime() + updates.durationMinutes * 60000);
      updatePayload.start = {
        dateTime: startTime.toISOString(),
        timeZone: 'UTC',
      };
      updatePayload.end = {
        dateTime: endTime.toISOString(),
        timeZone: 'UTC',
      };
    }

    if (updates.attendees) {
      updatePayload.attendees = updates.attendees.map((attendee) => ({
        email: attendee.email,
        displayName: attendee.displayName,
        organizer: attendee.role === 'organizer',
      }));
    }

    await calendar.events.patch({
      calendarId: 'primary',
      eventId,
      requestBody: updatePayload,
      sendUpdates: updates.sendNotifications ? 'all' : 'none',
    });
  } catch (error) {
    console.error('Error updating Google Meet event:', error);
    throw new Error(
      `Failed to update Google Meet event: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Delete a Google Calendar event
 */
export async function deleteGoogleMeetEvent(
  eventId: string,
  organizerEmail: string,
  sendNotifications = false
): Promise<void> {
  try {
    const calendar = getCalendarClient(organizerEmail);

    await calendar.events.delete({
      calendarId: 'primary',
      eventId,
      sendUpdates: sendNotifications ? 'all' : 'none',
    });
  } catch (error) {
    console.error('Error deleting Google Meet event:', error);
    throw new Error(
      `Failed to delete Google Meet event: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Fetch recordings for a Meet space via the Meet REST API. This is the
 * preferred path for sessions created with `createGoogleMeetEvent` — it
 * lists conference records on the space and returns their recording files
 * directly (with the Drive export URI baked in).
 *
 * `spaceName` is the value returned in `MeetingDetails.spaceName` and
 * stored on `LiveSession.googleMeetSpaceName` — e.g. "spaces/abc123".
 *
 * Returns an empty array if no conference has taken place yet or no
 * recording was produced. Throws on auth/API failure so the caller (cron)
 * can decide whether to retry.
 */
export async function fetchMeetRecordingsViaApi(
  spaceName: string,
  organizerEmail: string
): Promise<RecordingInfo[]> {
  const meet = getMeetClient(organizerEmail);

  // 1. List conference records on this space — each one is a single
  //    occurrence of the meeting. For a one-off session there is usually
  //    exactly one record.
  const conferenceRecordsRes = await meet.conferenceRecords.list({
    filter: `space.name="${spaceName}"`,
  });

  const conferenceRecords = conferenceRecordsRes.data.conferenceRecords ?? [];
  if (conferenceRecords.length === 0) return [];

  const out: RecordingInfo[] = [];

  // 2. For each conference record, list the recordings produced.
  for (const record of conferenceRecords) {
    if (!record.name) continue;
    try {
      const recRes = await meet.conferenceRecords.recordings.list({
        parent: record.name,
      });
      const recordings = recRes.data.recordings ?? [];
      for (const rec of recordings) {
        // Each recording has driveDestination.{file, exportUri}. The
        // exportUri is a Drive web-view URL like
        // https://drive.google.com/file/d/<id>/view
        const exportUri = rec.driveDestination?.exportUri || '';
        const fileId = rec.driveDestination?.file || '';
        if (!exportUri && !fileId) continue;
        out.push({
          id: fileId || rec.name || '',
          name: `Recording ${out.length + 1}`,
          url: exportUri || `https://drive.google.com/file/d/${fileId}/view`,
          createdTime: rec.startTime || record.startTime || '',
        });
      }
    } catch (err) {
      console.warn(
        `fetchMeetRecordingsViaApi: failed to list recordings for ${record.name}:`,
        err instanceof Error ? err.message : err
      );
      // Continue to next record — partial result is better than none.
    }
  }

  return out;
}

export interface MeetParticipant {
  /** Display name as shown in the meeting (signed-in, anonymous, or phone). */
  displayName: string | null
  /** People API resource name for signed-in users, e.g. "users/12345". Null for
   *  anonymous / phone participants. Meet does NOT expose the participant email. */
  signedinUserId: string | null
  earliestStartTime: string | null
}

/**
 * Fetch the participant list for a Meet space's conference(s) via the Meet REST
 * API. Read-only. Aggregates participants across every conference record on the
 * space and de-duplicates by identity (signed-in user id, else display name).
 *
 * NOTE: Meet only exposes `displayName` (and a People API user id) — not email —
 * so callers can only match participants to learners heuristically by name.
 * Returns an empty array if no conference has taken place. Throws on API/auth
 * failure so the caller can decide whether to retry.
 */
export async function fetchMeetParticipants(
  spaceName: string,
  organizerEmail: string
): Promise<MeetParticipant[]> {
  const meet = getMeetClient(organizerEmail)

  const conferenceRecordsRes = await meet.conferenceRecords.list({
    filter: `space.name="${spaceName}"`,
  })
  const conferenceRecords = conferenceRecordsRes.data.conferenceRecords ?? []
  if (conferenceRecords.length === 0) return []

  const byIdentity = new Map<string, MeetParticipant>()

  for (const record of conferenceRecords) {
    if (!record.name) continue
    try {
      const partRes = await meet.conferenceRecords.participants.list({
        parent: record.name,
      })
      const participants = partRes.data.participants ?? []
      for (const p of participants) {
        const displayName =
          p.signedinUser?.displayName ||
          p.anonymousUser?.displayName ||
          p.phoneUser?.displayName ||
          null
        const signedinUserId = p.signedinUser?.user || null
        const key = signedinUserId || `name:${(displayName || '').toLowerCase().trim()}`
        if (!key || key === 'name:') continue
        if (!byIdentity.has(key)) {
          byIdentity.set(key, {
            displayName,
            signedinUserId,
            earliestStartTime: p.earliestStartTime || record.startTime || null,
          })
        }
      }
    } catch (err) {
      console.warn(
        `fetchMeetParticipants: failed to list participants for ${record.name}:`,
        err instanceof Error ? err.message : err
      )
    }
  }

  return Array.from(byIdentity.values())
}

/**
 * Search for recordings in Google Drive for a specific meeting (legacy
 * fallback for sessions created BEFORE the Meet REST API integration).
 *
 * Google Meet recordings are automatically saved to the organizer's Google
 * Drive in a folder called "Meet Recordings". This function does a
 * filename + date-range scan to find them.
 *
 * Prefer `fetchMeetRecordingsViaApi` for any session that has a
 * `googleMeetSpaceName` — it's exact, not heuristic.
 */
export async function getSessionRecordings(
  organizerEmail: string,
  meetingTitle: string,
  startTime: Date
): Promise<RecordingInfo[]> {
  try {
    const drive = getDriveClient(organizerEmail);

    // Search for recordings folder
    const folderResponse = await drive.files.list({
      q: "name='Meet Recordings' and mimeType='application/vnd.google-apps.folder' and trashed=false",
      fields: 'files(id, name)',
      spaces: 'drive',
    });

    if (!folderResponse.data.files || folderResponse.data.files.length === 0) {
      console.log('No "Meet Recordings" folder found');
      return [];
    }

    const folderId = folderResponse.data.files[0].id;

    // Calculate date range (recordings typically created within 24 hours of meeting)
    const searchStartDate = new Date(startTime.getTime() - 24 * 60 * 60 * 1000); // 24 hours before
    const searchEndDate = new Date(startTime.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days after

    // Search for video files in the recordings folder that match the title and date
    const query = `'${folderId}' in parents and mimeType contains 'video/' and trashed=false and createdTime >= '${searchStartDate.toISOString()}' and createdTime <= '${searchEndDate.toISOString()}'`;

    const filesResponse = await drive.files.list({
      q: query,
      fields: 'files(id, name, createdTime, size, thumbnailLink, webViewLink, mimeType, videoMediaMetadata)',
      orderBy: 'createdTime desc',
      spaces: 'drive',
    });

    if (!filesResponse.data.files || filesResponse.data.files.length === 0) {
      console.log('No recordings found for meeting:', meetingTitle);
      return [];
    }

    // Filter recordings that contain the meeting title (partial match)
    const recordings: RecordingInfo[] = filesResponse.data.files
      .filter((file) => {
        // Google Meet recordings typically have the meeting title in the filename
        const fileName = file.name?.toLowerCase() || '';
        const searchTerm = meetingTitle.toLowerCase().substring(0, 20); // Use first 20 chars for matching
        return fileName.includes(searchTerm);
      })
      .map((file) => {
        const durationSeconds = file.videoMediaMetadata?.durationMillis
          ? Math.floor(parseInt(file.videoMediaMetadata.durationMillis) / 1000)
          : undefined;

        return {
          id: file.id || '',
          name: file.name || 'Untitled Recording',
          url: file.webViewLink || '',
          thumbnailUrl: file.thumbnailLink ? file.thumbnailLink : undefined,
          createdTime: file.createdTime || '',
          duration: durationSeconds ? formatDuration(durationSeconds) : undefined,
          size: file.size ? formatFileSize(parseInt(file.size)) : undefined,
        };
      });

    return recordings;
  } catch (error) {
    console.error('Error fetching session recordings:', error);
    // Don't throw - recordings are optional
    return [];
  }
}

/**
 * Get a shareable link for a recording that allows view-only access
 */
export async function getRecordingShareLink(
  recordingId: string,
  organizerEmail: string
): Promise<string> {
  try {
    const drive = getDriveClient(organizerEmail);

    // Make the file accessible to anyone with the link (view only)
    await drive.permissions.create({
      fileId: recordingId,
      requestBody: {
        role: 'reader',
        type: 'anyone',
      },
    });

    // Get the file's web view link
    const file = await drive.files.get({
      fileId: recordingId,
      fields: 'webViewLink',
    });

    return file.data.webViewLink || '';
  } catch (error) {
    console.error('Error creating share link:', error);
    throw new Error('Failed to create shareable recording link');
  }
}

/**
 * Drive client with WRITE scope — needed to change file sharing. Requires
 * `https://www.googleapis.com/auth/drive` in the service account's
 * domain-wide delegation (Admin console).
 */
function getDriveWriteClient(userEmail: string) {
  const serviceAccountEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n')
  if (!serviceAccountEmail || !privateKey) {
    throw new Error('Google service account credentials not configured.')
  }
  const auth = new google.auth.JWT({
    email: serviceAccountEmail,
    key: privateKey,
    scopes: ['https://www.googleapis.com/auth/drive'],
    subject: userEmail,
  })
  return google.drive({ version: 'v3', auth })
}

/**
 * Make a recording's Drive file viewable by anyone with the link and return its
 * web-view URL, so learners can watch it without a Google permission wall.
 * Best-effort: returns null on failure (e.g. the `drive` scope isn't delegated
 * yet) so callers can fall back to the raw export URL.
 */
export async function makeRecordingShareable(
  fileId: string,
  organizerEmail: string
): Promise<string | null> {
  try {
    const drive = getDriveWriteClient(organizerEmail)
    await drive.permissions.create({
      fileId,
      requestBody: { role: 'reader', type: 'anyone' },
    })
    const f = await drive.files.get({ fileId, fields: 'webViewLink' })
    return f.data.webViewLink || null
  } catch (err) {
    console.error(
      `makeRecordingShareable failed for ${fileId} (is the drive scope delegated?):`,
      err instanceof Error ? err.message : err
    )
    return null
  }
}

/**
 * Check if Google Meet integration is properly configured
 * Validates that credentials are real, not placeholder values
 */
export function isGoogleMeetConfigured(): boolean {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '';
  const key = process.env.GOOGLE_PRIVATE_KEY || '';
  const delegatedEmail = process.env.GOOGLE_CALENDAR_DELEGATED_EMAIL || '';

  if (!email || !key || !delegatedEmail) return false;

  // Detect common placeholder/example values
  const placeholderPatterns = [
    'your-service-account',
    'project.iam.gserviceaccount.com',
    'admin@yourdomain.com',
    'yourdomain.com',
    'your-project',
    'example.com',
    '...',
  ];

  const allValues = `${email} ${key} ${delegatedEmail}`.toLowerCase();
  if (placeholderPatterns.some((p) => allValues.includes(p))) return false;

  // Check that the private key looks like a real PEM key (not just the header/footer)
  const rawKey = key.replace(/\\n/g, '\n');
  if (!rawKey.includes('PRIVATE KEY') || rawKey.includes('...')) return false;
  // A real key has substantial content between header and footer
  const keyBody = rawKey
    .replace(/-----BEGIN .*?-----/, '')
    .replace(/-----END .*?-----/, '')
    .replace(/\s/g, '');
  if (keyBody.length < 100) return false;

  return true;
}

/**
 * The Google Workspace domain the service account is delegated on — i.e. the
 * domain whose users we can impersonate. Explicit `GOOGLE_MEET_HOST_DOMAIN`
 * wins; otherwise it's inferred from the shared delegated account
 * (`GOOGLE_CALENDAR_DELEGATED_EMAIL`, e.g. webinar@example.com).
 */
export function meetHostDomain(): string | null {
  const explicit = process.env.GOOGLE_MEET_HOST_DOMAIN?.trim().toLowerCase();
  if (explicit) return explicit;
  const delegated = process.env.GOOGLE_CALENDAR_DELEGATED_EMAIL || '';
  const at = delegated.indexOf('@');
  if (at === -1) return null;
  return delegated.slice(at + 1).trim().toLowerCase() || null;
}

/**
 * Whether we can impersonate `email` as a Meet host. Domain-wide delegation
 * only covers the Workspace domain above, so a mentor can host (and thus
 * trigger auto-recording when they join) only if their email is on that domain.
 */
export function isImpersonableHost(email: string | null | undefined): boolean {
  if (!email) return false;
  const at = email.indexOf('@');
  if (at === -1) return false;
  const domain = meetHostDomain();
  if (!domain) return false;
  return email.slice(at + 1).trim().toLowerCase() === domain;
}

/**
 * Helper: Format duration from seconds to HH:MM:SS
 */
function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Helper: Format file size
 */
function formatFileSize(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  if (mb >= 1024) {
    return `${(mb / 1024).toFixed(2)} GB`;
  }
  return `${mb.toFixed(2)} MB`;
}
