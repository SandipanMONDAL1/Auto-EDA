
"use client";

import { useRouter, usePathname } from "next/navigation";
import { If, Then, Else } from "react-if";
import styles from "./header.module.css";

export default function Header() {

    const router = useRouter();
    const pathname = usePathname();

    return (
        <header className={styles.header}>

            <div
                className={styles.logo}
                onClick={() => router.push("/chat")}
            >
                <div className={styles.logoIcon}>✦</div>
                <h2>Data Desk<span>.</span></h2>
            </div>

            <div className={styles.headerActions}>

                <If condition={pathname === "/dashboard"}>
                    <Then>
                        <button
                            className={styles.backBtn}
                            onClick={() => router.push("/chat")}
                        >
                            ← Back to Chat
                        </button>
                    </Then>

                    <Else>
                        <button
                            className={styles.historyBtn}
                            onClick={() => router.push("/chathistory")}
                        >
                            ◷ History
                        </button>

                        <button
                            className={styles.dashboardBtn}
                            onClick={() => router.push("/dashboard")}
                        >
                            ▦ Dashboard
                        </button>

                        <a
                            className={styles.newChatBtn}
                            href="/chat"
                        >
                            ＋ New Chat
                        </a>
                    </Else>
                </If>

            </div>

        </header>
    );
}
