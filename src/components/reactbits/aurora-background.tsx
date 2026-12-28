/**
 * ReactBits-inspired AuroraBackground with drifting theme-aware glow lobes,
 * sweeping diagonal light beams, and a subtle architectural dot-grid overlay.
 */
export function AuroraBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Subtle architectural dot grid */}
      <div
        className="absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.65) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      {/* Sweeping diagonal light beam */}
      <div className="aurora-beam absolute -top-24 left-0 h-[160%] w-[55%] blur-3xl" />

      {/* Drifting primary glow lobe */}
      <div className="aurora-blob-1 absolute -top-28 right-[-8%] h-[440px] w-[440px] rounded-full blur-[115px]" />

      {/* Drifting warm gold/secondary glow lobe */}
      <div className="aurora-blob-2 absolute -bottom-24 left-[-6%] h-[380px] w-[380px] rounded-full blur-[115px]" />
    </div>
  );
}
