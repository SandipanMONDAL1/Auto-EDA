import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";

export default function Login() {
    return (
        <div className="auth-container">
            <Suspense fallback={<p>Loading...</p>}>
                <SignIn
                    path="/login"
                    routing="path"
                    signUpUrl="/signup"
                    fallbackRedirectUrl="/chat"
                />
            </Suspense>
        </div>
    );
}