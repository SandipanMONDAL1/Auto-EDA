
"use client";

import { useRef, useState } from "react";
import { pipeline } from "@huggingface/transformers";

export default function VoiceChat({
    onTranscript,
    disabled = false
}: {
    onTranscript: (text: string) => void;
    disabled?: boolean;
}) {
    const [recording, setRecording] = useState(false);
    const [status, setStatus] = useState("");

    const model = useRef<any>(null);
    const recorder = useRef<MediaRecorder | null>(null);
    const chunks = useRef<Blob[]>([]);

    // Load Whisper Small
    const loadModel = async () => {
        if (model.current) return;

        model.current = await pipeline(
            "automatic-speech-recognition",
            "onnx-community/whisper-small",
            {
                dtype: "q8",
                device: "webgpu",

                progress_callback: (progress: any) => {
                    if (progress.status === "progress") {
                        setStatus(
                            `Downloading ${Math.round(progress.progress || 0)}%`
                        );
                    }

                    if (progress.status === "done") {
                        setStatus("Loading model...");
                    }
                }
            }
        );
    };

    // Convert audio to 16kHz mono
    const convertAudio = async (blob: Blob) => {
        const context = new AudioContext();

        try {
            const buffer = await context.decodeAudioData(
                await blob.arrayBuffer()
            );

            const offline = new OfflineAudioContext(
                1,
                Math.ceil(buffer.duration * 16000),
                16000
            );

            const source = offline.createBufferSource();
            source.buffer = buffer;
            source.connect(offline.destination);
            source.start();

            const result = await offline.startRendering();

            return result.getChannelData(0);
        } finally {
            await context.close();
        }
    };

    // Transcribe recorded audio
    const transcribe = async (blob: Blob) => {
        setStatus("Converting audio...");

        const audio = await convertAudio(blob);

        setStatus("Transcribing...");

        const result = await model.current(audio, {
            sampling_rate: 16000,
            task: "transcribe"
        });

        if (result.text?.trim()) {
            onTranscript(result.text.trim());
        }
    };

    // Start / Stop recording
    const toggleListening = async () => {
        if (disabled || status) return;

        if (recording) {
            recorder.current?.stop();
            setRecording(false);
            setStatus("Processing...");
            return;
        }

        try {
            setStatus("Loading Whisper...");

            await loadModel();

            setStatus("Starting microphone...");

            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    channelCount: 1,
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                }
            });

            const media = new MediaRecorder(stream);

            recorder.current = media;
            chunks.current = [];

            media.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    chunks.current.push(event.data);
                }
            };

            media.onstop = async () => {
                try {
                    const blob = new Blob(chunks.current, {
                        type: media.mimeType
                    });

                    await transcribe(blob);

                } catch (error) {
                    console.error("Whisper error:", error);
                    alert("Transcription failed. Check console.");
                } finally {
                    stream.getTracks().forEach(track => track.stop());
                    setRecording(false);
                    setStatus("");
                }
            };

            media.start();

            setRecording(true);
            setStatus("");

        } catch (error) {
            console.error("Voice error:", error);

            setRecording(false);
            setStatus("");

            alert("Could not load Whisper or access microphone.");
        }
    };

    return (
        <button
            type="button"
            onClick={toggleListening}
            disabled={disabled || !!status}
        >
            {status || (recording ? "⏹ Stop" : "🎤")}
        </button>
    );
}
