import { cn } from "@/lib/utils";

/**
 * Skill Doctor mark: the uploaded logo emblem (graduation cap, code brackets
 * and stethoscope) on its dark glow. Decorative next to the text name.
 */
export function SkillDoctorLogo({ className }: { className?: string }) {
  return (
    <img
      src="/brand/skill-doctor-mark.webp"
      alt=""
      aria-hidden="true"
      draggable={false}
      className={cn("shrink-0 rounded-[24%] object-cover", className)}
    />
  );
}
