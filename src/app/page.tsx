"use client";

import { useEffect } from "react";
import { supabase } from "@/lib/supabase";

export default function Home() {
  useEffect(() => {
    import("@/lib/timeleap").then((m) => m.boot(supabase));
  }, []);

  return (
    <>
      <div id="app" />
      <div id="modal" />
      <div className="toasts" id="toasts" aria-live="polite" />
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <symbol id="logo" viewBox="0 0 64 64">
          <g fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 17a9 9 0 0 1 13-8" />
            <path d="M55 17a9 9 0 0 0-13-8" />
            <rect x="28" y="4" width="8" height="4" rx="1.5" />
            <path d="M32 8v3" />
            <circle cx="32" cy="36" r="22" />
            <path d="M32 36 46 24" />
            <path d="M32 36 18 46" />
            <path d="M17 52l-4 6M47 52l4 6" />
          </g>
          <text x="22" y="32" fill="currentColor" fontFamily="Times New Roman,serif" fontWeight={700} fontSize={13} textAnchor="middle">L</text>
          <text x="42" y="49" fill="currentColor" fontFamily="Times New Roman,serif" fontWeight={700} fontSize={13} textAnchor="middle">T</text>
        </symbol>
      </svg>
    </>
  );
}
