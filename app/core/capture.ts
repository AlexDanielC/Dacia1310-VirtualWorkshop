import { VERSION } from "../version";

export const isDesktop = () => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

/** Version folder used for captures, e.g. "v0.1" for 0.1.x. */
export const captureFolder = () => `v${VERSION.split(".").slice(0, 2).join(".")}`;

function stamp() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

/**
 * Save a capture. Desktop: written next to the exe in Capturi/<version>/
 * (never overwritten). Browser: downloaded as a file.
 * Returns a human-readable location.
 */
export async function saveCapture(blob: Blob, label = "Captura"): Promise<string> {
  const name = `${label}_${stamp()}.png`;
  if (isDesktop()) {
    const { invoke } = await import("@tauri-apps/api/core");
    const bytes = new Uint8Array(await blob.arrayBuffer());
    return await invoke<string>("save_capture", bytes, {
      headers: { "x-file-name": encodeURIComponent(name), "x-folder": captureFolder() },
    });
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Dacia1310_${captureFolder()}_${name}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return a.download;
}
