"use client";

import { useEffect, useEffectEvent, useState, type ReactNode } from "react";

import { Button, ProgressBar } from "@/brand";

/** Shows something for a short time. It hides when the time is up, or when the student is ready. */
export function StudyTime({ seconds, onReady, children }: { seconds: number; onReady: () => void; children: ReactNode }) {
  const [left, setLeft] = useState(seconds);
  const ready = useEffectEvent(onReady);
  useEffect(() => {
    const timer = window.setInterval(() => {
      // Time only passes while the student can see the page.
      if (!document.hidden) setLeft((now) => now - 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (left <= 0) ready();
  }, [left]);
  return (
    <>
      {children}
      <div className="mt-6">
        <ProgressBar space="cogni" label="Time to look" value={(Math.max(0, left) / seconds) * 100} detail={`${Math.max(0, left)} seconds`} />
      </div>
      <Button className="mt-5 mb-1" onClick={onReady}>
        I Will Remember
      </Button>
    </>
  );
}
