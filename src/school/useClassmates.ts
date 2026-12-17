"use client";

import { useEffect, useState } from "react";

import { getBrowserClient } from "@/lib/supabase/client";
import { supabaseEnv } from "@/lib/supabase/env";

/**
 * Who is in the classroom now, through a private Supabase Realtime channel. The
 * database only lets students seated in this class join it. In the sample school
 * there is nobody else, so it is just this student.
 */
export function useClassmates(classId: string | null, studentId: string | null): ReadonlySet<string> {
  const [others, setOthers] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    if (!supabaseEnv || !classId || !studentId) return;
    const supabase = getBrowserClient();
    const channel = supabase.channel(`class:${classId}`, {
      config: { private: true, presence: { key: studentId } },
    });
    channel.on("presence", { event: "sync" }, () => setOthers(new Set(Object.keys(channel.presenceState()))));

    let live = true;
    void supabase.realtime.setAuth().then(() => {
      if (!live) return;
      channel.subscribe((status) => {
        if (status === "SUBSCRIBED") void channel.track({ at: new Date().toISOString() });
      });
    });
    return () => {
      live = false;
      void supabase.removeChannel(channel);
      setOthers(new Set());
    };
  }, [classId, studentId]);

  return studentId ? new Set([...others, studentId]) : others;
}
