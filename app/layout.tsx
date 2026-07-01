import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Yap — daily reps for creators",
  description:
    "Spin a prompt, yap for 60 seconds, get hook & retention feedback. English, Hindi, Hinglish.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <div className="mx-auto max-w-2xl lg:max-w-5xl px-4 py-6 min-h-screen">
          <header className="flex items-center justify-between mb-8">
            <Link href="/" className="text-xl font-black tracking-tight">
              yap<span className="text-accent">.</span>
            </Link>
            <nav className="flex gap-4 text-sm text-neutral-400">
              <Link href="/" className="hover:text-neutral-100">
                practice
              </Link>
              <Link href="/dashboard" className="hover:text-neutral-100">
                dashboard
              </Link>
              <Link href="/bank" className="hover:text-neutral-100">
                content
              </Link>
            </nav>
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
