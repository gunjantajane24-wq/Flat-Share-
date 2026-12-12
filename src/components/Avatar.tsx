import { Flatmate } from "@/lib/supabase";

const COLOR_MAP: Record<string, string> = {
  sky: "bg-sky-100 text-sky-700",
  emerald: "bg-emerald-100 text-emerald-700",
  amber: "bg-amber-100 text-amber-700",
  rose: "bg-rose-100 text-rose-700",
  violet: "bg-violet-100 text-violet-700",
  teal: "bg-teal-100 text-teal-700",
  orange: "bg-orange-100 text-orange-700",
  indigo: "bg-indigo-100 text-indigo-700",
};

export const AVATAR_COLORS = Object.keys(COLOR_MAP);

export function avatarClass(color: string): string {
  return COLOR_MAP[color] || COLOR_MAP.sky;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Avatar({ flatmate, size = "md" }: { flatmate: Flatmate; size?: "sm" | "md" | "lg" }) {
  const dims = size === "sm" ? "h-8 w-8 text-xs" : size === "lg" ? "h-12 w-12 text-base" : "h-10 w-10 text-sm";
  return (
    <div className={`${dims} ${avatarClass(flatmate.avatar_color)} rounded-full grid place-items-center font-semibold shrink-0`}>
      {initials(flatmate.name)}
    </div>
  );
}
