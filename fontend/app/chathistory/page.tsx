"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { getHistory, ChatSession } from "../functions/history";
import Header from "../components/Header";
import styles from "./history.module.css";

export default function ChatHistory() {

    const { userId, isLoaded } = useAuth();
    const router = useRouter();

    const [history, setHistory] = useState<ChatSession[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {

        if (!isLoaded) return;

        if (!userId) {
            router.replace("/login");
            return;
        }

        async function loadHistory() {
            try {
                const data = await getHistory(userId!);
                setHistory(data);
            } catch (error) {
                console.log(error);
            } finally {
                setLoading(false);
            }
        }

        loadHistory();

    }, [userId, isLoaded, router]);

    if (!isLoaded || loading) {
        return (
            <>
                <Header />
                <div className={styles.center}>
                    <div className={styles.loader}></div>
                    <p>Loading your conversations...</p>
                </div>
            </>
        );
    }

    return (
        <div className={styles.container}>

            <Header />

            <header className={styles.header}>
                <div>
                    <span className={styles.eyebrow}>YOUR WORKSPACE</span>
                    <h1>Chat History</h1>
                    <p>Pick up right where you left off.</p>
                </div>

                <button
                    className={styles.newChat}
                    onClick={() => router.push("/chat")}
                >
                    <span>＋</span> New Chat
                </button>
            </header>

            <div className={styles.sectionHeader}>
                <h2>Recent conversations</h2>
                <span>{history.length} conversations</span>
            </div>

            {history.length === 0 ? (

                <div className={styles.empty}>
                    <div className={styles.emptyIcon}>💬</div>
                    <h2>No conversations yet</h2>
                    <p>
                        Your conversations will appear here when you
                        start chatting with AI.
                    </p>
                    <button onClick={() => router.push("/chat")}>
                        Start a conversation
                    </button>
                </div>

            ) : (

                <div className={styles.grid}>

                    {history.map(session => {

                        const firstMessage = session.history.find(
                            msg => msg.role === "user"
                        );

                        const title = firstMessage?.content || "Untitled conversation";

                        return (
                            <div
                                key={session.session_id}
                                className={styles.card}
                                onClick={() => router.push(
                                    `/chathistory/${encodeURIComponent(session.session_id)}`
                                )}
                            >
                                <div className={styles.cardTop}>
                                    <div className={styles.chatIcon}>
                                        <span>✦</span>
                                    </div>

                                    <span className={styles.arrow}>↗</span>
                                </div>

                                <h3>{title.slice(0, 90)}</h3>

                                <div className={styles.cardBottom}>
                                    <span>
                                        {session.history.filter(
                                            msg => msg.role === "user"
                                        ).length} messages
                                    </span>

                                    <span className={styles.openText}>
                                        Open chat →
                                    </span>
                                </div>
                            </div>
                        );

                    })}

                </div>

            )}

        </div>
    );
}