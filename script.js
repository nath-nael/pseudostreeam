import { createDecartClient, models } from "@decartai/sdk";

let realtimeClient = null;
let stream = null;

// ELEMENTS
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const inputVideo = document.getElementById("input");
const outputVideo = document.getElementById("output");
const fileInput = document.getElementById("imageUpload");
const apiKey = import.meta.env.VITE_DECART_API_KEY;
// START
startBtn.addEventListener("click", async () => {
  try {
    // prevent multiple sessions (IMPORTANT buat hemat token)
    if (realtimeClient) {
      console.log("⚠️ Already running");
      return;
    }

    if (!fileInput.files.length) {
      alert("Please upload a reference image first.");
      return;
    }

    const model = models.realtime("lucy_2_rt");

    console.log("📷 Requesting camera...");

    // ✅ ambil kamera SEKALI saja
    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        frameRate: model.fps,
        width: model.width,
        height: model.height,
      },
      audio: false,
    });

    inputVideo.srcObject = stream;

    console.log("🔌 Connecting to Decart...");

    const client = createDecartClient({
      apiKey: "tes_QBhvtcqvJIWjNBKPXxzGPLQfYYNRxigsdBgKxRNgMDUzmUjuflBcUfaCuEmSXhOh",
      //  tes_iOwbwMMfNYICWfGZwmMjELgkOuinKQUEpUxdPQUORvKUkctdsmZvoWhUJhmhcFXB

      // apiKey : apiKey
    });

    realtimeClient = await client.realtime.connect(stream, {
      model,

      onRemoteStream: (transformedStream) => {
  console.log("✅ REMOTE STREAM RECEIVED");

  console.log("Tracks:", transformedStream.getTracks());

  outputVideo.srcObject = transformedStream;

  outputVideo.onloadedmetadata = () => {
    outputVideo.muted = true; // penting
    outputVideo.play().catch(err => {
      console.warn("Autoplay blocked:", err);
    });
  };
},
      onError: (err) => {
        console.error("❌ Realtime error:", err);
      },
    });

    console.log("⚙️ Sending config...");

    await realtimeClient.set({
      prompt: "Substitute the character in the video with the person in the reference image. Make it smooth",
      image: fileInput.files[0],
      enhance: true,
    });

    console.log("🔥 Stream started successfully");

    // toggle button UI
    startBtn.style.display = "none";
    stopBtn.style.display = "inline-block";

  } catch (error) {
    console.error("❌ Error starting stream:", error);
  }
});

// STOP
stopBtn.addEventListener("click", () => {
  console.log("🛑 Stopping...");

  // disconnect dari Decart
  if (realtimeClient) {
    try {
      realtimeClient.disconnect();
    } catch (e) {
      console.warn("Disconnect error:", e);
    }
    realtimeClient = null;
  }

  // stop camera
  if (stream) {
    stream.getTracks().forEach((track) => track.stop());
    stream = null;
  }

  // clear video
  inputVideo.srcObject = null;
  outputVideo.srcObject = null;

  // reset file input (optional)
  fileInput.value = "";

  // toggle button UI
  startBtn.style.display = "inline-block";
  stopBtn.style.display = "none";

  console.log("✅ Fully stopped");
});

// Tambahkan ini di bagian paling bawah script.js
const fpsDisplay = document.getElementById('fps-counter');

let lastFrameCount = 0;
let lastTime = performance.now();

setInterval(() => {
  // Cek apakah video 'output' sudah punya stream dan sedang berjalan
  if (outputVideo && outputVideo.getVideoPlaybackQuality) {
    const quality = outputVideo.getVideoPlaybackQuality();
    const currentTime = performance.now();
    
    const framesSinceLastTime = quality.totalVideoFrames - lastFrameCount;
    const timeElapsed = (currentTime - lastTime) / 1000;
    
    // Hitung FPS (Pastikan tidak membagi dengan nol)
    const fps = timeElapsed > 0 ? Math.round(framesSinceLastTime / timeElapsed) : 0;

    // Update tampilan hanya jika stream sudah aktif (FPS > 0)
    if (fps > 0) {
      fpsDisplay.innerHTML = `FPS Real-time: <span style="color: #6366f1;">${fps}</span>`;
    } else {
      fpsDisplay.innerHTML = `FPS Real-time: <span style="color: #9ca3af;">Waiting for Lucy...</span>`;
    }

    lastFrameCount = quality.totalVideoFrames;
    lastTime = currentTime;
  }
}, 1000);
