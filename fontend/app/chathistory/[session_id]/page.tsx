import { Suspense } from "react";
import PreviousChat from "./PreviousChat";

export default function Page() {
    return (
        <Suspense fallback={<p>Loading conversation...</p>}>
            <PreviousChat />
        </Suspense>
    );
}