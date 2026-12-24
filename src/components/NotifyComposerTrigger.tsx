"use client";

import { Bell } from "lucide-react";

export function NotifyComposerTrigger() {
  const handleOpen = () => {
    window.dispatchEvent(new CustomEvent("dhruv:open-notify-composer"));
    const inputEl = document.getElementById("twin-input-full");
    if (inputEl) {
      inputEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  return (
    <button
      type="button"
      onClick={handleOpen}
      className="m3-ease inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold hover:opacity-90"
      style={{
        backgroundColor: "var(--banner-ink)",
        color: "var(--banner-bg)",
      }}
    >
      <Bell className="h-3.5 w-3.5" aria-hidden="true" />
      Open Message Composer
    </button>
  );
}
