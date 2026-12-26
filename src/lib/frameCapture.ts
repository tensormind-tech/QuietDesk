/**
 * Browser-native Screen Capture API helper for snapping a YouTube player frame
 * without violating cross-origin iframe rules (no video downloading/ripping).
 */

interface DisplayMediaStreamOptionsCompat extends DisplayMediaStreamOptions {
  preferCurrentTab?: boolean;
  selfBrowserSurface?: "include" | "exclude";
}

function encodeCanvasCompressed(canvas: HTMLCanvasElement): string {
  const maxWidth = 1280;
  let targetCanvas = canvas;
  if (canvas.width > maxWidth) {
    const scale = maxWidth / canvas.width;
    const resized = document.createElement("canvas");
    resized.width = maxWidth;
    resized.height = Math.round(canvas.height * scale);
    const rCtx = resized.getContext("2d");
    if (rCtx) {
      rCtx.drawImage(canvas, 0, 0, resized.width, resized.height);
      targetCanvas = resized;
    }
  }
  const webp = targetCanvas.toDataURL("image/webp", 0.82);
  if (webp.startsWith("data:image/webp")) return webp;
  return targetCanvas.toDataURL("image/jpeg", 0.84);
}

export function isDisplayCaptureSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getDisplayMedia === "function"
  );
}

export async function startTabCaptureStream(
  onEnded?: () => void
): Promise<MediaStream> {
  const options: DisplayMediaStreamOptionsCompat = {
    video: {
      displaySurface: "browser",
    },
    audio: false,
    preferCurrentTab: true,
    selfBrowserSurface: "include",
  };
  const stream = await navigator.mediaDevices.getDisplayMedia(options);
  const track = stream.getVideoTracks()[0];
  if (track && onEnded) {
    track.addEventListener("ended", onEnded, { once: true });
  }
  return stream;
}

export function stopTabCaptureStream(stream: MediaStream | null) {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    try {
      track.stop();
    } catch {}
  }
}

export async function captureElementFrame(
  stream: MediaStream,
  element: HTMLElement
): Promise<string> {
  const video = document.createElement("video");
  video.srcObject = stream;
  video.muted = true;
  video.playsInline = true;

  await new Promise<void>((resolve, reject) => {
    const timeout = window.setTimeout(() => reject(new Error("Frame timeout")), 3000);
    video.onloadedmetadata = () => {
      window.clearTimeout(timeout);
      video
        .play()
        .then(() => resolve())
        .catch(() => resolve());
    };
    video.onerror = () => {
      window.clearTimeout(timeout);
      reject(new Error("Could not read capture stream"));
    };
  });

  // Allow one animation frame so the compositor paints the latest video frame
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) {
    video.srcObject = null;
    throw new Error("Capture stream has empty video dimensions");
  }

  const rect = element.getBoundingClientRect();
  const scaleX = vw / window.innerWidth;
  const scaleY = vh / window.innerHeight;

  const sx = Math.max(0, Math.round(rect.left * scaleX));
  const sy = Math.max(0, Math.round(rect.top * scaleY));
  const sw = Math.min(vw - sx, Math.max(1, Math.round(rect.width * scaleX)));
  const sh = Math.min(vh - sy, Math.max(1, Math.round(rect.height * scaleY)));

  const canvas = document.createElement("canvas");
  canvas.width = sw;
  canvas.height = sh;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    video.srcObject = null;
    throw new Error("Could not initialize canvas");
  }
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, sw, sh);
  video.srcObject = null;

  return encodeCanvasCompressed(canvas);
}

export async function blobToCompressedDataUrl(blob: Blob): Promise<string> {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("Could not initialize canvas");
  }
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  return encodeCanvasCompressed(canvas);
}
