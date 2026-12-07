"use client";

import {
  Barcode,
  Camera,
  ImageIcon,
  Images,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

interface LiveCameraPanelProps {
  mode: "photo" | "barcode";
  onModeChange: (mode: "photo" | "barcode") => void;
  onCapturePhoto: (dataUrl: string, base64: string) => void;
  onSelectGalleryFile: (file: File) => void;
  onDetectBarcode: (code: string) => void;
  onSamplePhoto: () => void;
  disabled?: boolean;
}

export function LiveCameraPanel({
  mode,
  onModeChange,
  onCapturePhoto,
  onSelectGalleryFile,
  onDetectBarcode,
  onSamplePhoto,
  disabled,
}: LiveCameraPanelProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastCodeRef = useRef<{ code: string; ts: number }>({ code: "", ts: 0 });
  const scannerCleanupRef = useRef<(() => void) | null>(null);

  const [facingMode, setFacingMode] = useState<"environment" | "user">(
    "environment"
  );
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanningStatus, setScanningStatus] = useState<string>(
    "Aponta para o código de barras"
  );

  const stopCamera = useCallback(() => {
    if (scannerCleanupRef.current) {
      scannerCleanupRef.current();
      scannerCleanupRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function startStream() {
      stopCamera();
      setCameraError(null);

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setCameraError(
          "Câmara ao vivo indisponível neste browser. Usa a galeria abaixo."
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => {});
          setCameraReady(true);
        }
      } catch {
        if (!cancelled) {
          setCameraError(
            "Permissão de câmara não concedida. Podes enviar uma foto da galeria ou pesquisar."
          );
        }
      }
    }

    void startStream();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [facingMode, stopCamera]);

  // Real-time barcode decoding when mode === "barcode" and camera is ready
  useEffect(() => {
    if (mode !== "barcode" || !cameraReady || !videoRef.current || disabled) {
      return;
    }

    let stopped = false;
    setScanningStatus("Aponta para o código de barras da embalagem");

    async function startBarcodeScanner() {
      try {
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        if (stopped || !videoRef.current) return;

        const reader = new BrowserMultiFormatReader();
        const controls = await reader.decodeFromVideoElement(
          videoRef.current,
          (result) => {
            if (stopped || !result) return;
            const code = result.getText()?.trim();
            if (!code) return;
            const now = Date.now();
            if (
              lastCodeRef.current.code === code &&
              now - lastCodeRef.current.ts < 3500
            ) {
              return;
            }
            lastCodeRef.current = { code, ts: now };
            setScanningStatus(`Código lido: ${code}`);
            if ("vibrate" in navigator) {
              try {
                navigator.vibrate(60);
              } catch {
                // ignore vibrate errors
              }
            }
            onDetectBarcode(code);
          }
        );

        scannerCleanupRef.current = () => {
          controls.stop();
        };
      } catch {
        if (!stopped) {
          setScanningStatus("Usa a pesquisa de código de barras abaixo.");
        }
      }
    }

    void startBarcodeScanner();

    return () => {
      stopped = true;
      if (scannerCleanupRef.current) {
        scannerCleanupRef.current();
        scannerCleanupRef.current = null;
      }
    };
  }, [mode, cameraReady, disabled, onDetectBarcode]);

  function handleShutterClick() {
    const video = videoRef.current;
    if (!video || !cameraReady || disabled) return;

    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 480;
    const maxDim = 640; // Compact size -> super fast Gemini vision upload
    let width = vw;
    let height = vh;
    if (width > maxDim || height > maxDim) {
      if (width > height) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
    const base64 = dataUrl.split(",")[1] || "";
    onCapturePhoto(dataUrl, base64);
  }

  return (
    <div className="camera-studio">
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onSelectGalleryFile(f);
          e.target.value = "";
        }}
        style={{ display: "none" }}
      />

      <div className="camera-viewfinder">
        {cameraError ? (
          <div className="camera-fallback">
            <Camera size={28} color="#989da6" />
            <p>{cameraError}</p>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                className="deck-pill active"
                onClick={() => galleryInputRef.current?.click()}
              >
                <Images size={14} />
                <span>Abrir galeria</span>
              </button>
              <button
                type="button"
                className="deck-pill"
                onClick={onSamplePhoto}
              >
                <ImageIcon size={14} />
                <span>Foto exemplo</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              className="camera-video"
              playsInline
              muted
              autoPlay
            />

            {!cameraReady && (
              <div className="camera-loading-overlay">
                <Loader2 size={22} className="spin" />
                <span>A iniciar câmara...</span>
              </div>
            )}

            {/* Mode overlay pill */}
            <div className="camera-mode-overlay">
              <button
                type="button"
                className={`cam-mode-pill ${mode === "photo" ? "active" : ""}`}
                onClick={() => onModeChange("photo")}
              >
                <Camera size={12} />
                <span>Foto prato</span>
              </button>
              <button
                type="button"
                className={`cam-mode-pill ${mode === "barcode" ? "active" : ""}`}
                onClick={() => onModeChange("barcode")}
              >
                <Barcode size={12} />
                <span>Cód. barras</span>
              </button>
            </div>

            {/* Reticle overlay */}
            {mode === "barcode" ? (
              <div className="barcode-reticle">
                <div className="barcode-frame">
                  <span className="barcode-laser" />
                </div>
                <span className="barcode-hint">{scanningStatus}</span>
              </div>
            ) : (
              <div className="photo-reticle" aria-hidden="true">
                <span className="reticle-corner tl" />
                <span className="reticle-corner tr" />
                <span className="reticle-corner bl" />
                <span className="reticle-corner br" />
              </div>
            )}

            {/* Bottom viewfinder bar: Gallery | Shutter | Flip/Sample */}
            <div className="camera-controls-bar">
              <button
                id="btn-camera-gallery"
                type="button"
                className="cam-side-btn"
                onClick={() => galleryInputRef.current?.click()}
                disabled={disabled}
                title="Escolher da galeria"
              >
                <Images size={18} />
                <span>Galeria</span>
              </button>

              {mode === "photo" ? (
                <button
                  id="btn-camera-shutter"
                  type="button"
                  className="cam-shutter-btn"
                  onClick={handleShutterClick}
                  disabled={!cameraReady || disabled}
                  aria-label="Tirar foto da refeição"
                >
                  <span className="cam-shutter-inner" />
                </button>
              ) : (
                <div className="cam-scanning-pill">
                  <Barcode size={16} />
                  <span>A ler código...</span>
                </div>
              )}

              <button
                type="button"
                className="cam-side-btn"
                onClick={() =>
                  setFacingMode((f) =>
                    f === "environment" ? "user" : "environment"
                  )
                }
                title="Trocar câmara"
              >
                <RefreshCw size={17} />
                <span>Virar</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
