
"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@clerk/nextjs";
import { If, Then, Else } from "react-if";

import Header from "../components/Header";
import styles from "./dashboard.module.css";

const API = "http://127.0.0.1:8000";

export default function Dashboard() {

    const { userId, isLoaded, getToken } = useAuth();

    const [file, setFile] = useState<File | null>(null);
    const [html, setHtml] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Redirect if not logged in
    useEffect(() => {
        if (isLoaded && !userId) {
            window.location.href = "/login";
        }
    }, [isLoaded, userId]);

    // Generate dashboard
    const generateDashboard = async (e: React.FormEvent<HTMLFormElement>) => {

        e.preventDefault();

        if (!file) {
            setError("Please select a file");
            return;
        }

        if (!userId) {
            setError("Authentication required");
            return;
        }

        setLoading(true);
        setError("");

        try {

            const token = await getToken();

            if (!token) {
                throw new Error("Authentication token not found");
            }

            const form = new FormData();

            form.append("file", file);

            form.append("data", JSON.stringify({
                user_id: userId
            }));

            const response = await fetch(`${API}/dashboard`, {

                method: "POST",

                headers: {
                    Authorization: `Bearer ${token}`
                },

                body: form

            });

            if (!response.ok) {
                throw new Error("Dashboard generation failed");
            }

            const result = await response.text();

            if (!result.toLowerCase().includes("<html")) {
                throw new Error("Invalid HTML response");
            }

            setHtml(result);

        } catch (err) {

            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong"
            );

        } finally {
            setLoading(false);
        }

    };

    // Download dashboard
    const downloadHTML = () => {

        const url = URL.createObjectURL(
            new Blob([html], { type: "text/html" })
        );

        const a = document.createElement("a");

        a.href = url;
        a.download = "dashboard.html";
        a.click();

        URL.revokeObjectURL(url);
    };

    // Wait for Clerk
    if (!isLoaded || !userId) {
        return <div>Loading...</div>;
    }

    return (

        <div className={styles.container}>

            <Header />

            <main className={styles.main}>

                <If condition={!html}>

                    <Then>

                        <form
                            className={styles.uploadSection}
                            onSubmit={generateDashboard}
                        >

                            <div className={styles.icon}>✦</div>

                            <h1>Turn your data into insights.</h1>

                            <p>
                                Upload your dataset and generate an AI dashboard.
                            </p>

                            {/* FILE UPLOAD */}

                            <label htmlFor="file" className={styles.uploadBox}>

                                <span className={styles.uploadIcon}>↑</span>

                                <span className={styles.uploadTitle}>
                                    {file?.name || "Upload your dataset"}
                                </span>

                                <span className={styles.uploadDescription}>
                                    Click here to browse your files
                                </span>

                                <span className={styles.fileTypes}>
                                    CSV · XLSX · XLS
                                </span>

                            </label>

                            <input
                                id="file"
                                type="file"
                                hidden
                                accept=".csv,.xlsx,.xls"
                                disabled={loading}
                                onChange={(e) => {
                                    setFile(e.target.files?.[0] || null);
                                    setError("");
                                }}
                            />

                            {/* FILE PREVIEW */}

                            <If condition={!!file}>

                                <Then>

                                    <div className={styles.filePreview}>

                                        <span>📄 {file?.name}</span>

                                        <button
                                            type="button"
                                            onClick={() => setFile(null)}
                                        >
                                            ✕
                                        </button>

                                    </div>

                                </Then>

                            </If>

                            {/* ERRORS */}

                            <If condition={!!error}>

                                <Then>

                                    <div className={styles.error}>
                                        {error}
                                    </div>

                                </Then>

                            </If>

                            {/* GENERATE */}

                            <button
                                type="submit"
                                className={styles.generate}
                                disabled={loading || !userId}
                            >
                                {loading
                                    ? "Generating..."
                                    : "Generate Dashboard →"}
                            </button>

                            {/* LOADING */}

                            <If condition={loading}>

                                <Then>

                                    <div className={styles.loading}>

                                        <div className={styles.spinner}></div>

                                        <p>
                                            AI is analyzing your dataset...
                                        </p>

                                        <span>
                                            Creating charts and visualizations. Please wait.
                                        </span>

                                    </div>

                                </Then>

                            </If>

                        </form>

                    </Then>

                    <Else>

                        {/* GENERATED DASHBOARD */}

                        <div className={styles.result}>

                            <div className={styles.resultHeader}>

                                <div>
                                    <h2>Dashboard Generated ✨</h2>
                                    <p>Your AI dashboard is ready.</p>
                                </div>

                                <div className={styles.actions}>

                                    <button onClick={downloadHTML}>
                                        ↓ Download HTML
                                    </button>

                                    <button onClick={() => {
                                        setFile(null);
                                        setHtml("");
                                        setError("");
                                    }}>
                                        + New Dashboard
                                    </button>

                                </div>

                            </div>

                            <div className={styles.preview}>

                                <iframe
                                    title="Generated Dashboard"
                                    srcDoc={html}
                                    sandbox="allow-scripts"
                                    className={styles.iframe}
                                />

                            </div>

                        </div>

                    </Else>

                </If>

            </main>

        </div>
    );
}
