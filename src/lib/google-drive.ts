// ============================================================
// Google Drive import — picker, token, and download
// ============================================================
// This module's whole job is to end up holding a `File`, which then goes
// through the exact same parseFile() path as a drag-and-dropped upload. It
// deliberately knows nothing about React or about parsing.
//
// Scope is drive.file, NOT drive.readonly. drive.file only ever grants access
// to the individual file the teacher picked in the Picker, and is a
// non-sensitive scope. drive.readonly (what the old build used) is a
// *restricted* scope: it hands over the whole Drive and requires a paid annual
// security assessment to publish. Do not "fix" a 404 by widening this.
//
// The access token lives in module memory only. It never reaches a cookie, our
// server, or the database, and it dies with the tab.

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_PICKER_API_KEY ?? "";

/** When false the Drive button is not rendered at all — see SETUP.md Step 8. */
export const isDriveConfigured = Boolean(CLIENT_ID && API_KEY);

export const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";

/**
 * The Picker needs the Cloud project number. It is the prefix of the OAuth
 * client id, so deriving it saves Amanda a third value to copy — and saves the
 * failure mode where the two disagree.
 */
const APP_ID = CLIENT_ID.split("-")[0];

const MAX_BYTES = 20 * 1024 * 1024; // must match file-parsers.ts

const GOOGLE_DOC = "application/vnd.google-apps.document";
const GOOGLE_SLIDES = "application/vnd.google-apps.presentation";
const GOOGLE_SHEET = "application/vnd.google-apps.spreadsheet";

const PPTX = "application/vnd.openxmlformats-officedocument.presentationml.presentation";
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/** What the Picker will let the teacher choose. Mirrors ACCEPTED_EXTENSIONS. */
const SUPPORTED_MIME_TYPES = [
  GOOGLE_DOC,
  GOOGLE_SLIDES,
  GOOGLE_SHEET,
  "application/pdf",
  PPTX,
  DOCX,
  "text/plain",
  "text/csv",
  "text/markdown",
  "text/tab-separated-values",
];

/**
 * A problem the teacher can act on (declined consent, blocked popup, a file we
 * can't read). Same split as FileProblemError in file-parsers.ts: anything that
 * is *not* one of these is our bug and must not be blamed on their document.
 */
export class DriveProblemError extends Error {}

// ─────────────────────────── token ───────────────────────────

let cachedToken: { value: string; expiresAt: number } | null = null;

export function clearDriveToken() {
  cachedToken = null;
}

/**
 * Get a Drive access token, showing Google's popup only when we don't already
 * have a live one.
 *
 * `prompt: ""` (rather than the old build's `"consent"`) means the second and
 * every later import in a session is a single click with no consent screen.
 */
export function requestDriveToken(hint?: string): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return Promise.resolve(cachedToken.value);
  }
  const gis = window.google?.accounts?.oauth2;
  if (!gis) {
    throw new DriveProblemError(
      "Google's sign-in script hasn't loaded yet. Give it a moment and try again."
    );
  }

  return new Promise((resolve, reject) => {
    const client = gis.initTokenClient({
      client_id: CLIENT_ID,
      scope: DRIVE_SCOPE,
      callback: (res) => {
        if (res.error || !res.access_token) {
          return reject(
            new DriveProblemError(
              "Google didn't grant access. Try again and choose Allow — we only ever see the one file you pick."
            )
          );
        }
        cachedToken = {
          value: res.access_token,
          expiresAt: Date.now() + res.expires_in * 1000,
        };
        resolve(res.access_token);
      },
      // The old build had no error_callback, so a blocked popup left the
      // spinner turning forever with nothing to click.
      error_callback: (err) => reject(popupError(err)),
    });
    client.requestAccessToken(hint ? { prompt: "", hint } : { prompt: "" });
  });
}

/** Sentinel for "the teacher closed the window", which is not a failure. */
export const DRIVE_CANCELLED = new DriveProblemError("cancelled");

function popupError(err: GoogleDrive.TokenError): Error {
  if (err.type === "popup_closed") return DRIVE_CANCELLED;
  if (err.type === "popup_failed_to_open") {
    return new DriveProblemError(
      "Your browser blocked the Google window. Look for a blocked-popup icon in the address bar, allow popups for this site, and try again."
    );
  }
  return new DriveProblemError(
    "Couldn't open the Google window. Check your internet connection and try again."
  );
}

// ─────────────────────────── picker ───────────────────────────

/**
 * Show the Drive file browser. Resolves with the chosen file, or with null when
 * the teacher closes it — cancelling is not an error and must not raise a banner.
 */
export function openDrivePicker(token: string): Promise<GoogleDrive.PickedDoc | null> {
  const picker = window.google?.picker;
  if (!picker) {
    throw new DriveProblemError(
      "Google's file browser hasn't loaded yet. Give it a moment and try again."
    );
  }

  return new Promise((resolve) => {
    // Three tabs, in the order a teacher wants them. These have to be separate
    // views: setEnableDrives(true) turns a view into a *shared drives* browser
    // rather than adding shared drives to it, so putting it on the only view
    // hides My Drive completely.
    const mine = new picker.DocsView(picker.ViewId.DOCS)
      .setOwnedByMe(true)
      .setIncludeFolders(true)
      .setSelectFolderEnabled(false)
      .setMimeTypes(SUPPORTED_MIME_TYPES.join(","));

    const sharedWithMe = new picker.DocsView(picker.ViewId.DOCS)
      .setOwnedByMe(false)
      .setIncludeFolders(true)
      .setSelectFolderEnabled(false)
      .setMimeTypes(SUPPORTED_MIME_TYPES.join(","));

    const sharedDrives = new picker.DocsView(picker.ViewId.DOCS)
      .setEnableDrives(true)
      .setIncludeFolders(true)
      .setSelectFolderEnabled(false)
      .setMimeTypes(SUPPORTED_MIME_TYPES.join(","));

    const instance = new picker.PickerBuilder()
      .addView(mine)
      .addView(sharedWithMe)
      .addView(sharedDrives)
      .enableFeature(picker.Feature.SUPPORT_DRIVES)
      .setOAuthToken(token)
      .setDeveloperKey(API_KEY)
      // REQUIRED for drive.file. Without setAppId the picker opens perfectly
      // and then every download 404s, which looks like a broken file rather
      // than a config mistake.
      .setAppId(APP_ID)
      .setTitle("Pick a file to turn into a game")
      .setCallback((data) => {
        if (data.action === picker.Action.PICKED) {
          resolve(data.docs?.[0] ?? null);
          instance.dispose();
        } else if (data.action === picker.Action.CANCEL) {
          resolve(null);
          instance.dispose();
        }
      })
      .build();

    instance.setVisible(true);
  });
}

// ─────────────────────── download / export ───────────────────────

type ExportPlan = {
  /** Absent means "download the stored bytes as-is". */
  exportAs?: string;
  fileName: string;
  warning?: string;
  /** Used when Google refuses the preferred export (usually size). */
  fallback?: { exportAs: string; fileName: string };
};

const KNOWN_EXT = /\.(pdf|pptx|docx|ppt|doc|txt|csv|md|tsv|xlsx|xls)$/i;

/** Name the download so parseFile's extension switch lands on the right parser. */
function withExtension(name: string, ext: string): string {
  return `${name.replace(KNOWN_EXT, "")}.${ext}`;
}

/**
 * Google-native files have no bytes to download — they must be exported to a
 * real format first. Which format is chosen entirely by what our parsers do
 * best with:
 *
 * - Docs → text/plain. Exporting .docx would only round-trip through JSZip to
 *   the same flattened text, for ten times the bytes.
 * - Slides → .pptx, NOT text/plain. parsePptx() reads ppt/notesSlides/*, and
 *   for teacher decks the speaker notes are often where the definitions live.
 *   Slides' plain-text export drops them silently.
 * - Sheets → text/csv. .xlsx isn't in parseFile's switch at all. Drive exports
 *   only the first tab, so that carries a warning.
 */
function exportPlan(doc: GoogleDrive.PickedDoc): ExportPlan {
  switch (doc.mimeType) {
    case GOOGLE_DOC:
      return { exportAs: "text/plain", fileName: withExtension(doc.name, "txt") };
    case GOOGLE_SLIDES:
      return {
        exportAs: PPTX,
        fileName: withExtension(doc.name, "pptx"),
        fallback: { exportAs: "text/plain", fileName: withExtension(doc.name, "txt") },
      };
    case GOOGLE_SHEET:
      return {
        exportAs: "text/csv",
        fileName: withExtension(doc.name, "csv"),
        warning: `Only the first tab of "${doc.name}" was imported — that's a Google limitation, not a bug. If you need the other tabs, copy them into the first one and import again.`,
      };
    default:
      if (doc.mimeType.startsWith("application/vnd.google-apps.")) {
        throw new DriveProblemError(
          "Mastery Arcade can't read Google Forms, Drawings, or Sites yet. Try a Doc, a Slides deck, a Sheet, or a PDF."
        );
      }
      return { fileName: doc.name };
  }
}

function driveUrl(id: string, exportAs?: string): string {
  const base = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}`;
  return exportAs
    ? `${base}/export?mimeType=${encodeURIComponent(exportAs)}`
    : `${base}?alt=media&supportsAllDrives=true`;
}

/** Google's JSON error reason, e.g. "exportSizeLimitExceeded". */
async function errorReason(res: Response): Promise<string> {
  try {
    const body = await res.json();
    return body?.error?.errors?.[0]?.reason ?? body?.error?.status ?? "";
  } catch {
    return "";
  }
}

async function fetchAsBlob(
  doc: GoogleDrive.PickedDoc,
  plan: ExportPlan,
  token: string
): Promise<{ blob: Blob; fileName: string }> {
  const res = await fetch(driveUrl(doc.id, plan.exportAs), {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.ok) return { blob: await res.blob(), fileName: plan.fileName };

  if (res.status === 401) throw new UnauthorizedError();

  const reason = await errorReason(res);

  // Drive refuses to export above ~10 MB, which is under our own 20 MB limit.
  if (reason === "exportSizeLimitExceeded") {
    if (plan.fallback) {
      return fetchAsBlob(doc, { ...plan.fallback, fallback: undefined }, token);
    }
    throw new DriveProblemError(
      `Google couldn't convert "${doc.name}" — it's too large. Open it in Google Docs, use File → Download → Plain text, and upload that file instead.`
    );
  }

  if (res.status === 403 || res.status === 404) {
    throw new DriveProblemError(
      `Google wouldn't hand over "${doc.name}". If it lives in a shared drive, try making your own copy first, then pick that.`
    );
  }

  console.error(`Drive download failed (${res.status} ${reason}) for`, doc);
  throw new Error(
    `Something went wrong on our end while fetching "${doc.name}" from Google Drive — this is an app problem, not a problem with your file.`
  );
}

/** Internal: a stale token, which is worth one silent retry. */
class UnauthorizedError extends Error {}

/**
 * The whole import, end to end: pick → download → a `File` the wizard can hand
 * straight to parseFile(). Returns null when the teacher cancels.
 */
export async function importFromDrive(
  hint?: string
): Promise<{ file: File; warning?: string } | null> {
  let token = await requestDriveToken(hint);
  const doc = await openDrivePicker(token);
  if (!doc) return null;

  // Only real binaries report a size; Google-native files report 0 or nothing.
  if (doc.sizeBytes && doc.sizeBytes > MAX_BYTES) {
    throw new DriveProblemError(
      "That file is larger than 20 MB. Try splitting it into smaller files."
    );
  }

  const plan = exportPlan(doc);

  let result;
  try {
    result = await fetchAsBlob(doc, plan, token);
  } catch (err) {
    if (!(err instanceof UnauthorizedError)) throw err;
    // The token went stale between the picker and the download. Get a fresh
    // one and try once more before bothering the teacher about it.
    clearDriveToken();
    token = await requestDriveToken(hint);
    try {
      result = await fetchAsBlob(doc, plan, token);
    } catch (retryErr) {
      if (retryErr instanceof UnauthorizedError) {
        throw new DriveProblemError(
          "Your Google session expired. Click Google Drive again to reconnect."
        );
      }
      throw retryErr;
    }
  }

  const file = new File([result.blob], result.fileName, {
    type: result.blob.type || plan.exportAs || doc.mimeType,
    lastModified: Date.now(),
  });
  return { file, warning: plan.warning };
}
