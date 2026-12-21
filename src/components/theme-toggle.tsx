import { Moon, Sun } from "lucide-react";
import { cn } from "@/components/ui";

/**
 * Light / dark switch. The click is handled by THEME_SCRIPT (src/lib/theme.ts), which runs before hydration;
 * the icon is chosen by CSS, so this is a plain server component with no state.
 */
export function ThemeToggle({
  className,
  label = "Mode clair / sombre",
  bare = false,
}: {
  className?: string;
  label?: string;
  /** Skip the landing-page styling (its tokens only exist inside .site); style it with className. */
  bare?: boolean;
}) {
  return (
    <button
      type="button"
      data-theme-toggle
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex shrink-0 items-center justify-center transition",
        !bare && "size-9 rounded-full border border-line text-fg-2 hover:bg-surface-2 hover:text-fg",
        className,
      )}
    >
      <Moon className="size-4 dark:hidden" />
      <Sun className="hidden size-4 dark:block" />
    </button>
  );
}
