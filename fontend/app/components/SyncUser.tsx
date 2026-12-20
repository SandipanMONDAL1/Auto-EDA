
"use client";

import { useUser } from "@clerk/nextjs";
import { useEffect, useRef } from "react";

const API = "http://127.0.0.1:8000";

export default function SyncUser() {

    const { user, isLoaded, isSignedIn } = useUser();
    const syncedUser = useRef<string | null>(null);

    useEffect(() => {

        if (!isLoaded || !isSignedIn || !user) return;

        if (syncedUser.current === user.id) return;

        const syncUser = async () => {

            try {

                const response = await fetch(`${API}/sync-user`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        clerk_id: user.id,
                        name: user.fullName || user.username || "User",
                        email: user.primaryEmailAddress?.emailAddress || null
                    })
                });

                if (!response.ok) {
                    console.error("API Error:", response.status, await response.text());
                    return;
                }

                syncedUser.current = user.id;
                console.log("User synced successfully");

            } catch (error) {
                console.error("FastAPI connection failed:", error);
            }

        };

        syncUser();

    }, [isLoaded, isSignedIn, user]);

    return null;
}
