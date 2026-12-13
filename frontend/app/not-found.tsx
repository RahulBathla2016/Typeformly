import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-bg-subtle px-6 text-center text-ink">
      <div className="max-w-md rounded-card border border-border bg-bg p-8 shadow-sm">
        <p className="text-[13px] font-semibold text-accent">404</p>
        <h1 className="mt-1 text-[22px] font-semibold">Page not found</h1>
        <p className="mt-2 text-[14px] text-ink-soft">
          That form or page doesn&apos;t exist, or it hasn&apos;t been published yet.
        </p>
        <Link href="/dashboard" className="mt-6 inline-block">
          <Button>Back to dashboard</Button>
        </Link>
      </div>
    </main>
  );
}
