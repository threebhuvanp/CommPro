import { Monitor, Moon, Sun } from "lucide-react";
import { motion } from "motion/react";
import { useTheme, type ThemePreference } from "../context/ThemeContext";

const OPTIONS: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

export function ThemeToggle({
  variant = "segmented",
}: {
  variant?: "segmented" | "compact";
}) {
  const { theme, resolvedTheme, setTheme, cycleTheme } = useTheme();

  if (variant === "compact") {
    const Icon = theme === "system" ? Monitor : resolvedTheme === "dark" ? Moon : Sun;
    const nextLabel =
      theme === "light" ? "Dark" : theme === "dark" ? "System" : "Light";

    return (
      <button
        type="button"
        onClick={cycleTheme}
        title={`Theme: ${theme} (click for ${nextLabel})`}
        aria-label={`Current theme ${theme}, switch to ${nextLabel}`}
        className="inline-flex items-center gap-1.5 rounded-full border border-[#D9D2C5] bg-[#FAF8F4] px-3 py-1.5 text-xs font-medium tracking-wide text-[#242522] transition-colors hover:border-[#A18B68] hover:bg-[#F3F0E9] dark:border-[#2E2F29] dark:bg-[#1E1F1B] dark:text-[#F3F0E9] dark:hover:border-[#C5B08B]/60 dark:hover:bg-[#262722]"
      >
        <Icon className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
        <span className="capitalize">{theme}</span>
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Theme preference"
      className="grid grid-cols-3 gap-1 rounded-full border border-[#D9D2C5] bg-[#EAE4D8]/60 p-1 dark:border-[#2E2F29] dark:bg-[#1A1B18]"
    >
      {OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = theme === opt.value;
        return (
          <motion.button
            key={opt.value}
            type="button"
            onClick={() => setTheme(opt.value)}
            whileTap={{ scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 26 }}
            aria-pressed={active}
            className={`flex items-center justify-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors ${
              active
                ? "bg-[#FAF8F4] text-[#242522] shadow-2xs dark:bg-[#2B2C26] dark:text-[#F3F0E9]"
                : "text-[#6E6A61] hover:text-[#242522] dark:text-[#9E998E] dark:hover:text-[#F3F0E9]"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{opt.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
