import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../theme/ThemeContext.jsx";
import { button, text } from "../../theme/color.js";

const ThemeToggle = ({ className = "", variant = "ghost" }) => {
  const { toggleTheme, isDark } = useTheme();
  const shouldReduceMotion = useReducedMotion();

  const variantClasses =
    variant === "header"
      ? "relative inline-flex items-center justify-center"
      : `relative flex h-8 w-8 items-center justify-center ${button.ghost} ${text.brandHover}`;

  const iconMotion = shouldReduceMotion
    ? {
        initial: false,
        animate: { opacity: 1, rotate: 0, scale: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.08 },
      }
    : {
        initial: { opacity: 0, rotate: isDark ? -65 : 65, scale: 0.65 },
        animate: { opacity: 1, rotate: 0, scale: 1 },
        exit: { opacity: 0, rotate: isDark ? 65 : -65, scale: 0.65 },
        transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
      };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`${variantClasses} ${className}`.trim()}
      data-theme-mode={isDark ? "dark" : "light"}
      title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
    >
      <span className="relative inline-flex h-[18px] w-[18px] items-center justify-center">
        <AnimatePresence mode="wait" initial={false}>
          {isDark ? (
            <motion.span
              key="sun"
              {...iconMotion}
              className="inline-flex items-center justify-center text-amber-400"
            >
              <Sun size={17} aria-hidden="true" />
            </motion.span>
          ) : (
            <motion.span
              key="moon"
              {...iconMotion}
              className="inline-flex items-center justify-center"
            >
              <Moon size={17} aria-hidden="true" />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </button>
  );
};

export default ThemeToggle;
