
"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useAuth } from "@clerk/nextjs";
import { useChat } from "@ai-sdk/react";
import { TextStreamChatTransport, UIMessage } from "ai";
import { For } from "react-haiku";
import { If, Then, Else } from "react-if";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import Header from "../components/Header";
import VoiceChat from "../components/VoiceChat";
import styles from "./chat.module.css";

const API = "http://127.0.0.1:8000";

export default function Chat() {

    const { userId, isLoaded, getToken } = useAuth();

    const [input, setInput] = useState("");
    const [file, setFile] = useState<File | null>(null);

    const fileRef = useRef<File | null>(null);
    const userRef = useRef("");

    // Store Clerk user ID
    useEffect(() => {

        if (isLoaded && userId) {
            userRef.current = userId;
        }

    }, [isLoaded, userId]);

    // Redirect if not logged in
    useEffect(() => {

        if (isLoaded && !userId) {
            window.location.href = "/login";
        }

    }, [isLoaded, userId]);

    // Voice transcript
    const handleTranscript = useCallback((text: string) => {

        setInput(prev => prev + (prev ? " " : "") + text);

    }, []);

    // AI connection
    const { messages, sendMessage, status, error } = useChat({

        transport: new TextStreamChatTransport({

            api: `${API}/AI_chat`,

            fetch: async (_url, options) => {

                const body = JSON.parse(String(options?.body));

                const messages = body.messages as UIMessage[];

                const lastMessage = messages[messages.length - 1];

                const message = lastMessage.parts.reduce(
                    (text, part) => {

                        if (part.type === "text") {
                            return text + part.text;
                        }

                        return text;

                    },
                    ""
                );

                // Get Clerk authentication token
                const token = await getToken();

                if (!token) {
                    throw new Error("Authentication required");
                }

                const headers = {
                    Authorization: `Bearer ${token}`
                };

                // File chat
                if (fileRef.current) {

                    const form = new FormData();

                    form.append("file", fileRef.current);

                    form.append("data", JSON.stringify({
                        message,
                        user_id: userRef.current
                    }));

                    fileRef.current = null;

                    return fetch(`${API}/ragchat`, {
                        method: "POST",
                        headers,
                        body: form,
                        signal: options?.signal
                    });

                }

                // Normal chat
                return fetch(`${API}/AI_chat`, {

                    method: "POST",

                    headers: {
                        ...headers,
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        message,
                        user_id: userRef.current
                    }),

                    signal: options?.signal

                });

            }

        })

    });

    const loading = status === "submitted" || status === "streaming";

    // Send message
    const handleSend = () => {

        if ((!input.trim() && !file) || loading || !userId) return;

        fileRef.current = file;

        sendMessage({
            text: input.trim() || `Analyze ${file?.name}`
        });

        setInput("");
        setFile(null);

    };

    // Wait for Clerk authentication
    if (!isLoaded || !userId) {
        return <div>Loading...</div>;
    }

    return (

        <div className={styles.container}>

            {/* HEADER */}
            <Header />

            {/* MESSAGES */}
            <main className={styles.main}>

                <If condition={messages.length === 0}>

                    <Then>

                        <div className={styles.welcome}>

                            <h1>What can I help with?</h1>

                            <p>
                                Ask anything or upload a file to analyze.
                            </p>

                        </div>

                    </Then>

                    <Else>

                        <div className={styles.messages}>

                            <For each={messages} render={(msg) => (

                                <div
                                    key={msg.id}
                                    className={`${styles.message} ${styles[msg.role]}`}
                                >

                                    <If condition={msg.role === "assistant"}>

                                        <Then>

                                            <div className={styles.avatar}>
                                                AI
                                            </div>

                                        </Then>

                                    </If>

                                    <div className={styles.messageText}>

                                        <For each={msg.parts} render={(part, index) => {

                                            if (part.type === "text") {

                                                return (

                                                    <ReactMarkdown
                                                        key={`${msg.id}-${index}`}
                                                        remarkPlugins={[remarkGfm]}
                                                    >
                                                        {part.text}
                                                    </ReactMarkdown>

                                                );

                                            }

                                            return null;

                                        }} />

                                    </div>

                                </div>

                            )} />

                            <If condition={status === "submitted"}>

                                <Then>

                                    <div className={styles.typing}>
                                        <span></span>
                                        <span></span>
                                        <span></span>
                                    </div>

                                </Then>

                            </If>

                        </div>

                    </Else>

                </If>

                <If condition={!!error}>

                    <Then>

                        <p className={styles.error}>
                            {error?.message}
                        </p>

                    </Then>

                </If>

            </main>

            {/* INPUT */}
            <footer className={styles.footer}>

                <div className={styles.inputBox}>

                    <If condition={!!file}>

                        <Then>

                            <div className={styles.filePreview}>

                                📎 {file?.name}

                                <button onClick={() => setFile(null)}>
                                    ✕
                                </button>

                            </div>

                        </Then>

                    </If>

                    <textarea
                        value={input}
                        placeholder="Ask anything..."
                        rows={1}
                        disabled={loading}
                        onChange={(e) => setInput(e.target.value)}
                    />

                    <div className={styles.actions}>

                        <input
                            type="file"
                            id="chat-file"
                            hidden
                            disabled={loading}
                            accept=".pdf,.csv,.xlsx,.xls,.txt,.docx"
                            onChange={(e) => {
                                setFile(e.target.files?.[0] || null);
                                e.target.value = "";
                            }}
                        />

                        <label
                            htmlFor="chat-file"
                            className={styles.attach}
                        >
                            +
                        </label>

                        {/* VOICE INPUT */}
                        <VoiceChat
                            onTranscript={handleTranscript}
                            disabled={loading}
                        />

                        {/* SEND */}
                        <button
                            className={styles.send}
                            onClick={handleSend}
                            disabled={
                                loading ||
                                !userId ||
                                (!input.trim() && !file)
                            }
                        >
                            {loading ? "..." : "↑"}
                        </button>

                    </div>

                </div>

                <p className={styles.note}>
                    Data Desk AI can make mistakes. Verify important information.
                </p>

            </footer>

        </div>

    );

}
