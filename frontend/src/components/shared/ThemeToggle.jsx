import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { useTheme } from 'next-themes'
import { Moon, Sun } from 'lucide-react'
import { Button } from '../ui/button'
import { cn } from '@/lib/utils'

/**
 * Light/dark theme toggle. Reads/writes next-themes; the `.dark` class on
 * <html> swaps the CSS-variable tokens defined in src/index.css.
 *
 * The app's ThemeProvider starts on `system` (auto-detect the OS/browser
 * preference) until the user explicitly picks light or dark here.
 */
const ThemeToggle = ({ className = '' }) => {
    const { theme, resolvedTheme, setTheme } = useTheme();
    const [mounted, setMounted] = useState(false);

    // avoid hydration mismatch: render placeholder until mounted
    useEffect(() => setMounted(true), []);

    const isDark = (resolvedTheme ?? theme) === 'dark';
    const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    const buttonClassName = cn(
        'h-9 w-9 rounded-full border border-border/60 bg-card transition-colors hover:!bg-muted hover:!text-primary',
        className,
    );

    if (!mounted) {
        return (
            <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Toggle theme"
                className={buttonClassName}
            >
                <Sun className="h-5 w-5" aria-hidden="true" />
            </Button>
        );
    }

    return (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            className={buttonClassName}
            aria-label={label}
            aria-pressed={isDark}
            title={label}
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
        >
            {/* target mode icon; cross-fades + rotates between sun / moon */}
            <span className="relative h-5 w-5">
                <Sun
                    className={cn(
                        'absolute inset-0 h-5 w-5 transition-all duration-300 ease-out',
                        isDark ? 'rotate-0 scale-100 opacity-100' : 'rotate-90 scale-0 opacity-0',
                    )}
                    aria-hidden="true"
                />
                <Moon
                    className={cn(
                        'absolute inset-0 h-5 w-5 transition-all duration-300 ease-out',
                        isDark ? '-rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100',
                    )}
                    aria-hidden="true"
                />
            </span>
        </Button>
    )
}

ThemeToggle.propTypes = {
    className: PropTypes.string,
}

export default ThemeToggle
