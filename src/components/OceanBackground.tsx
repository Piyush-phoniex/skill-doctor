import { FibreBackground } from "@/components/FibreBackground";

/** Fixed deep-black backdrop: a faint ember glow and flowing 3D orange strands. */
export function OceanBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-svh overflow-hidden bg-black">
      {/* Faint warm glow behind the figure, right of centre */}
      <div className="absolute inset-0 bg-[radial-gradient(75%_65%_at_76%_42%,rgba(124,42,6,0.24)_0%,rgba(56,18,3,0.12)_38%,transparent_68%)]" />

      {/* Soft ember light low on the page */}
      <div className="ocean-glow absolute -bottom-56 left-1/2 h-[520px] w-[150vw] -translate-x-1/2 rounded-[100%] bg-[radial-gradient(closest-side,rgba(255,110,24,0.16),rgba(180,60,8,0.06)_55%,transparent_75%)] blur-2xl" />

      {/* Flowing 3D orange strands and soft embers */}
      <FibreBackground layer="back" className="ocean-fibres absolute inset-0 block h-full w-full" />

      {/* Dim the left side so the copy stays readable over the strands */}
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.55)_0%,rgba(0,0,0,0.24)_28%,transparent_48%)]" />

      {/* Soft vignette to black at the bottom */}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_0%,transparent_58%,rgba(0,0,0,0.55)_100%)]" />
    </div>
  );
}
