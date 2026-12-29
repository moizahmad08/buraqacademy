"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const FAQ_ITEMS = [
  {
    q: "How fast is my student portal unlocked after uploading a payment receipt?",
    a: "As soon as you upload your Easypaisa (0345 3027074 — Farooq Ahmad Khan) receipt photo or PDF, our admin team receives an instant alert. Most payments are verified within a few hours, generating your official receipt number and unlocking all CBTs and notes automatically.",
  },
  {
    q: "What happens if my mobile internet or electricity drops during a timed CBT?",
    a: "Every single answer you select is autosaved to our server with an offline retry queue. When you reconnect, all saved answers and your question palette return immediately. If your phone restarted, you can resume after 90 seconds of inactivity or ask an admin to clear your exam lock.",
  },
  {
    q: "Can I use Buraq Academy on both my Android phone and my laptop?",
    a: "Yes! Any device is allowed with no device registration limit. However, to protect student accounts from sharing, only one session can be active at a time—logging in on a new device automatically signs out the older session.",
  },
  {
    q: "Are Urdu and Islamiat/Arabic questions displayed properly right-to-left?",
    a: "Yes. Our CBT engine automatically detects Urdu and Arabic script and renders stems, options, and explanations cleanly right-to-left with generous line spacing on both Android phones and desktop browsers.",
  },
  {
    q: "Can I try the CBT exam screen before paying?",
    a: "Absolutely! Click 'Try free 10-MCQ demo' at the top of the page—no login or signup is required. You will experience the exact same timed exam screen, Urdu/Arabic RTL rendering, and instant result review.",
  },
];

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={item.q}
            className="overflow-hidden rounded-2xl border transition-all duration-300"
            style={{
              backgroundColor: "var(--theme-card-bg)",
              borderColor: isOpen
                ? "var(--theme-accent)"
                : "var(--theme-card-border)",
            }}
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold sm:text-base cursor-pointer"
              style={{ color: "var(--theme-ink-primary)" }}
            >
              <span>{item.q}</span>
              <ChevronDown
                className={cn(
                  "h-5 w-5 shrink-0 transition-transform duration-300",
                  isOpen && "rotate-180"
                )}
                style={{ color: "var(--theme-accent)" }}
              />
            </button>
            <div
              className={cn(
                "grid transition-all duration-300 ease-out",
                isOpen
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0"
              )}
            >
              <div className="overflow-hidden">
                <p
                  className="px-5 pb-5 text-sm leading-relaxed"
                  style={{ color: "var(--theme-ink-secondary)" }}
                >
                  {item.a}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
