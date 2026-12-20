import { ClerkProvider } from "@clerk/nextjs";
import SyncUser from "./components/SyncUser";
import "./globals.css";

export default function RootLayout({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        <ClerkProvider>
          <SyncUser />
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
