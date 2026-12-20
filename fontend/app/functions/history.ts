import axios from "axios";

const API = "http://127.0.0.1:8000";

export type ChatMessage = {
    role: "user" | "assistant";
    content: string | null;
};

export type ChatSession = {
    session_id: string;
    history: ChatMessage[];
};

export async function getHistory(userId: string) {
    const res = await axios.post(`${API}/history`, {
        user_id: userId
    });

    return res.data.flat() as ChatSession[];
}