/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Type declarations for Google APIs used by the Drive Picker.
 *
 * - Google API client (gapi)  – loads the Picker library
 * - Google Identity Services  – provides OAuth 2.0 token flow
 * - Google Picker              – file-selection UI
 */

declare global {
  interface Window {
    gapi: {
      load: (
        api: string,
        options: { callback: () => void; onerror?: () => void }
      ) => void;
    };
    google: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: {
              access_token?: string;
              error?: string;
            }) => void;
          }) => {
            requestAccessToken: (opts?: { prompt?: string }) => void;
          };
        };
      };
      picker: {
        PickerBuilder: new () => GooglePickerBuilder;
        DocsView: new (viewId?: string) => GoogleDocsView;
        Action: { PICKED: string; CANCEL: string };
        ViewId: { DOCS: string };
      };
    };
  }
}

interface GooglePickerBuilder {
  addView(view: GoogleDocsView): GooglePickerBuilder;
  setOAuthToken(token: string): GooglePickerBuilder;
  setDeveloperKey(key: string): GooglePickerBuilder;
  setAppId(appId: string): GooglePickerBuilder;
  setCallback(callback: (data: GooglePickerCallbackData) => void): GooglePickerBuilder;
  setTitle(title: string): GooglePickerBuilder;
  setSize(width: number, height: number): GooglePickerBuilder;
  enableFeature(feature: any): GooglePickerBuilder;
  build(): { setVisible(visible: boolean): void };
}

interface GoogleDocsView {
  setIncludeFolders(include: boolean): GoogleDocsView;
  setMimeTypes(mimeTypes: string): GoogleDocsView;
  setSelectFolderEnabled(enabled: boolean): GoogleDocsView;
}

interface GooglePickerCallbackData {
  action: string;
  docs: Array<{
    id: string;
    name: string;
    mimeType: string;
    url: string;
    sizeBytes?: number;
    type: string;
  }>;
}

export {};
