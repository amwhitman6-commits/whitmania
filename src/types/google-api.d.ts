// ============================================================
// Ambient types for the two Google scripts loaded at runtime
// ============================================================
// The DefinitelyTyped packages (@types/gapi.client, @types/google.picker) are
// stale, pull in transitive @types/gapi, and describe roughly fifty times more
// surface than the handful of calls used in src/lib/google-drive.ts. This file
// is smaller than the dependency and can't drift out from under us.
//
// tsconfig includes **/*.ts, so nothing has to be registered for this to apply.

export {}; // makes this a module, so `declare global` is legal

declare global {
  namespace GoogleDrive {
    /** One row the teacher chose in the Picker. */
    interface PickedDoc {
      id: string;
      name: string;
      mimeType: string;
      /** Absent or 0 for Google-native files, which have no stored bytes. */
      sizeBytes?: number;
      url?: string;
    }

    interface PickerResponse {
      action: string;
      docs?: PickedDoc[];
    }

    interface TokenResponse {
      access_token: string;
      /** Seconds. Google currently issues one hour. */
      expires_in: number;
      scope?: string;
      error?: string;
      error_description?: string;
    }

    /** Popup-level failures, which arrive separately from `callback`. */
    interface TokenError {
      type: string; // "popup_failed_to_open" | "popup_closed" | ...
      message?: string;
    }

    interface TokenClient {
      requestAccessToken(options?: { prompt?: string; hint?: string }): void;
    }

    interface DocsView {
      setIncludeFolders(v: boolean): DocsView;
      setSelectFolderEnabled(v: boolean): DocsView;
      setEnableDrives(v: boolean): DocsView;
      setOwnedByMe(v: boolean): DocsView;
      setMimeTypes(types: string): DocsView;
    }

    interface Picker {
      setVisible(v: boolean): void;
      dispose(): void;
    }

    interface PickerBuilder {
      addView(view: DocsView): PickerBuilder;
      enableFeature(feature: string): PickerBuilder;
      setOAuthToken(token: string): PickerBuilder;
      setDeveloperKey(key: string): PickerBuilder;
      setAppId(appId: string): PickerBuilder;
      setTitle(title: string): PickerBuilder;
      setCallback(cb: (data: PickerResponse) => void): PickerBuilder;
      build(): Picker;
    }
  }

  interface Window {
    gapi?: {
      load(api: string, callback: () => void): void;
    };
    google?: {
      accounts: {
        oauth2: {
          initTokenClient(config: {
            client_id: string;
            scope: string;
            callback: (response: GoogleDrive.TokenResponse) => void;
            error_callback?: (error: GoogleDrive.TokenError) => void;
          }): GoogleDrive.TokenClient;
        };
      };
      picker: {
        PickerBuilder: new () => GoogleDrive.PickerBuilder;
        DocsView: new (viewId?: string) => GoogleDrive.DocsView;
        ViewId: { DOCS: string };
        Action: { PICKED: string; CANCEL: string };
        Feature: { SUPPORT_DRIVES: string };
        Response: { ACTION: string; DOCUMENTS: string };
      };
    };
  }
}
