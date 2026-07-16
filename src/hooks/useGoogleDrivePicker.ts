"use client";

import { useCallback, useState } from "react";

// ---------------------------------------------------------------------------
// Google Drive Picker hook
// ---------------------------------------------------------------------------
// Wraps the Google Identity Services + Picker API so the Create-Game page can
// let teachers pick files straight from their Drive instead of downloading to
// their desktop first.
//
// Required env vars (all NEXT_PUBLIC_):
//   NEXT_PUBLIC_GOOGLE_API_KEY       – Browser-restricted API key (Picker API)
//   NEXT_PUBLIC_GOOGLE_CLIENT_ID     – OAuth 2.0 client ID (Web application)
//   NEXT_PUBLIC_GOOGLE_APP_ID        – Google Cloud project number
// ---------------------------------------------------------------------------

const SCOPES =
  "https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.readonly";

/** Supported MIME types teachers can pick from Drive */
const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
  "text/csv",
  "text/plain",
  // Google Workspace native types (exported on download)
  "application/vnd.google-apps.document",
  "application/vnd.google-apps.presentation",
  "application/vnd.google-apps.spreadsheet",
].join(",");

/** Map Google Workspace types to export MIME + file extension */
const WORKSPACE_EXPORT: Record<string, { mime: string; ext: string }> = {
  "application/vnd.google-apps.document": { mime: "application/pdf", ext: ".pdf" },
  "application/vnd.google-apps.presentation": { mime: "application/pdf", ext: ".pdf" },
  "application/vnd.google-apps.spreadsheet": { mime: "text/csv", ext: ".csv" },
};

export interface DriveFileResult {
  name: string;
  mimeType: string;
  driveId: string;
  blob: Blob;
}

interface Options {
  onFilePicked: (result: DriveFileResult) => void;
  onError?: (error: Error) => void;
}

/** Load an external script, deduping by src. */
function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load: ${src}`));
    document.head.appendChild(script);
  });
}

export function useGoogleDrivePicker({ onFilePicked, onError }: Options) {
  const [isLoading, setIsLoading] = useState(false);

  const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_API_KEY ?? "";
  const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
  const APP_ID = process.env.NEXT_PUBLIC_GOOGLE_APP_ID ?? "";

  const isConfigured = Boolean(API_KEY && CLIENT_ID);

  // ---- Main flow --------------------------------------------------------

  const openPicker = useCallback(async () => {
    if (!isConfigured) {
      onError?.(
        new Error(
          "Google Drive is not configured yet. Ask your admin to set NEXT_PUBLIC_GOOGLE_API_KEY and NEXT_PUBLIC_GOOGLE_CLIENT_ID."
        )
      );
      return;
    }

    setIsLoading(true);

    try {
      // 1. Load Google scripts in parallel
      await Promise.all([
        loadScript("https://apis.google.com/js/api.js"),
        loadScript("https://accounts.google.com/gsi/client"),
      ]);

      // 2. Load Picker library
      await new Promise<void>((resolve, reject) => {
        window.gapi.load("picker", { callback: resolve, onerror: reject });
      });

      // 3. Get OAuth access token
      const accessToken = await new Promise<string>((resolve, reject) => {
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: CLIENT_ID,
          scope: SCOPES,
          callback: (resp) => {
            if (resp.error || !resp.access_token) {
              reject(new Error(resp.error ?? "No access token"));
            } else {
              resolve(resp.access_token);
            }
          },
        });
        client.requestAccessToken({ prompt: "" });
      });

      // 4. Build & show the Picker
      const view = new window.google.picker.DocsView()
        .setIncludeFolders(true)
        .setMimeTypes(ALLOWED_MIME_TYPES);

      const builder = new window.google.picker.PickerBuilder()
        .addView(view)
        .setOAuthToken(accessToken)
        .setDeveloperKey(API_KEY)
        .setTitle("Select a file from Google Drive")
        .setSize(900, 600)
        .setCallback(async (data) => {
          if (data.action === "picked" && data.docs.length > 0) {
            const doc = data.docs[0];
            try {
              await downloadAndReturn(doc, accessToken);
            } catch (err) {
              onError?.(
                err instanceof Error ? err : new Error("Download failed")
              );
            }
          }
          setIsLoading(false);
        });

      if (APP_ID) builder.setAppId(APP_ID);

      builder.build().setVisible(true);
    } catch (err) {
      setIsLoading(false);
      onError?.(
        err instanceof Error ? err : new Error("Failed to open Google Drive")
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [API_KEY, CLIENT_ID, APP_ID, isConfigured]);

  // ---- Download helper ---------------------------------------------------

  async function downloadAndReturn(
    doc: { id: string; name: string; mimeType: string },
    token: string
  ) {
    let downloadUrl: string;
    let fileName = doc.name;
    let mimeType = doc.mimeType;

    const exportInfo = WORKSPACE_EXPORT[doc.mimeType];
    if (exportInfo) {
      // Google Workspace file → export to a portable format
      downloadUrl = `https://www.googleapis.com/drive/v3/files/${doc.id}/export?mimeType=${encodeURIComponent(exportInfo.mime)}`;
      if (!fileName.endsWith(exportInfo.ext)) {
        fileName += exportInfo.ext;
      }
      mimeType = exportInfo.mime;
    } else {
      downloadUrl = `https://www.googleapis.com/drive/v3/files/${doc.id}?alt=media`;
    }

    const res = await fetch(downloadUrl, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      throw new Error(`Drive download failed: ${res.status} ${res.statusText}`);
    }

    const blob = await res.blob();

    onFilePicked({
      name: fileName,
      mimeType,
      driveId: doc.id,
      blob,
    });
  }

  return { openPicker, isLoading, isConfigured };
}
