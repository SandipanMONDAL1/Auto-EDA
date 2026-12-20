
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { For } from "react-haiku";
import { If, Then, Else } from "react-if";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import Header from "../../components/Header";
import { getHistory, ChatMessage } from "../../functions/history";
import styles from "./history.module.css";

export default function PreviousChat() {

    const { session_id } = useParams<{ session_id: string }>(); // directly extract session_id from url parameters without passing it as a prop
    const { userId, isLoaded } = useAuth();
    const router = useRouter();

    const [history, setHistory] = useState<ChatMessage[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {

        if (!isLoaded) return;

        if (!userId) {
            router.replace("/login");
            return;
        }

        async function loadChat() {
            try {
                const data = await getHistory(userId!);

                const session = data.find(
                    item => item.session_id === session_id
                );

                if (!session) {
                    setError("Chat not found");
                    return;
                }

                setHistory(
                    session.history.filter(msg => msg.content?.trim())
                );

            } catch (err) {
                console.error(err);
                setError("Unable to load conversation");
            } finally {
                setLoading(false);
            }
        }

        loadChat();

    }, [userId, isLoaded, session_id, router]);

    return (
        <div className={styles.container}>

            <Header />

            <main className={styles.main}>

                <If condition={!isLoaded || loading}>
                    <Then>
                        <div className={styles.center}>
                            <div className={styles.loader}></div>
                            <p>Loading conversation...</p>
                        </div>
                    </Then>

                    <Else>
                        <If condition={!!error}>
                            <Then>
                                <div className={styles.center}>
                                    <h2>{error}</h2>

                                    <button onClick={() => router.push("/chathistory")}>
                                        Back to History
                                    </button>
                                </div>
                            </Then>

                            <Else>
                                <div className={styles.heading}>
                                    <button onClick={() => router.push("/chathistory")}>
                                        ← Back to History
                                    </button>

                                    <h1>Previous Conversation</h1>
                                </div>

                                <div className={styles.messages}>

                                    <For
                                        each={history}
                                        render={(msg: ChatMessage, index?: number) => (
                                            <div
                                                key={`${session_id}-${index}`}
                                                className={
                                                    msg.role === "user"
                                                        ? styles.userMessage
                                                        : styles.assistantMessage
                                                }
                                            >
                                                {msg.role === "assistant" && (
                                                    <div className={styles.avatar}>AI</div>
                                                )}

                                                <div className={styles.messageContent}>
                                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                                        {msg.content || ""}
                                                    </ReactMarkdown>
                                                </div>
                                            </div>
                                        )}
                                    />

                                </div>
                            </Else>
                        </If>
                    </Else>
                </If>

            </main>
        </div>
    );
}
