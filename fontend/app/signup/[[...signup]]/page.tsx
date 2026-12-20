import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";

export default function Signup() {
    return (
        <div className="auth-container">
            <Suspense fallback={<p>Loading...</p>}>
                <SignUp
                    path="/signup"
                    routing="path"
                    signInUrl="/login"
                    fallbackRedirectUrl="/chat"
                />
            </Suspense>
        </div>
    );
}