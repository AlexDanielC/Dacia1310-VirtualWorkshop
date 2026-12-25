/// <reference types="vite/client" />

declare const __APP_VERSION__: string;

interface Window {
  /** Present when running inside the Tauri desktop shell. */
  __TAURI_INTERNALS__?: unknown;
  /** Test hook used by the Playwright capture spec. */
  __workshop?: import("./main").WorkshopApi;
}
