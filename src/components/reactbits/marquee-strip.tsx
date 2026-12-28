import { Sparkles } from "lucide-react";

const ITEMS = [
  "ETEA PST Complete Series",
  "ETEA CT Preparation",
  "ETEA SST General & Science",
  "Urdu & Arabic RTL Support",
  "Server-Timed 100-MCQ CBTs",
  "Grok AI PDF / Word Exam Import",
  "Instant Subject Analytics",
  "One Account • Anti-Sharing Shield",
  "KP Teaching Merit Calculator",
];

/**
 * Smooth infinite marquee ticker strip showcasing ETEA cadres and platform capabilities.
 */
export function MarqueeStrip() {
  return (
    <div
      className="overflow-hidden border-y py-3.5 transition-colors duration-300"
      style={{
        backgroundColor: "var(--theme-section-alt)",
        borderColor: "var(--theme-card-border)",
      }}
    >
      <div className="marquee-track flex items-center gap-8">
        {[...ITEMS, ...ITEMS].map((item, idx) => (
          <div
            key={`${item}-${idx}`}
            className="inline-flex shrink-0 items-center gap-2.5 text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--theme-ink-secondary)" }}
          >
            <Sparkles
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: "var(--theme-gold)" }}
            />
            <span>{item}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
