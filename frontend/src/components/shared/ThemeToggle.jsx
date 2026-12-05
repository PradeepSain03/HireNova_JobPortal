import { useEffect, useState } from 'react'
import { useTheme } from 'next-themes'
import { Moon, Sun } from 'lucide-react'
import { Button } from '../ui/button'

/**
 * Light/dark theme toggle. Reads/writes next-themes; the `.dark` class on
 * <html> swaps the CSS-variable tokens defined in src/index.css.
 */
const ThemeToggle = () => {
    const { theme, resolvedTheme, setTheme } = useTheme();
    const [mounted, setMounted] = useState(false);

    // avoid hydration mismatch: render placeholder until mounted
    useEffect(() => setMounted(true), []);

    const isDark = (resolvedTheme ?? theme) === 'dark';

    if (!mounted) {
        return (
            <Button variant="ghost" size="icon" aria-label="Toggle theme" className="h-9 w-9">
                <Sun className="h-5 w-5" aria-hidden="true" />
            </Button>
        );
    }

    return (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
        >
            {isDark ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
        </Button>
    )
}

export default ThemeToggle
