"use client";

import { useEffect } from "react";

import { Button, EmptyState } from "@/brand";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="flex min-h-dvh items-center justify-center p-5">
      <EmptyState
        title="Something Went Wrong"
        text="Saved results are safe. Open the page again to carry on."
        action={<Button onClick={reset}>Open Again</Button>}
      />
    </main>
  );
}
