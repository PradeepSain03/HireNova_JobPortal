import { useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Check, Search, X } from 'lucide-react';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { cn } from '@/lib/utils';

/**
 * Searchable picker driven by a fixed option list.
 * - multiple=false → single value, must be picked from the list
 * - multiple=true  → up to `max` values, shown as removable chips
 */
const SearchSelect = ({
    id,
    label,
    placeholder = 'Search…',
    options,
    value,
    onChange,
    multiple = false,
    max = 5,
    hint,
    required = false,
    disabled = false,
}) => {
    const [draft, setDraft] = useState('');
    const [open, setOpen] = useState(false);
    const containerRef = useRef(null);

    const selected = useMemo(
        () => (multiple ? (Array.isArray(value) ? value : []) : (value ? [value] : [])),
        [multiple, value],
    );
    const maxReached = multiple && selected.length >= max;

    const suggestions = useMemo(() => {
        const query = draft.trim().toLowerCase();
        return options
            .filter((option) => !selected.some((item) => item.toLowerCase() === option.toLowerCase()))
            .filter((option) => (query ? option.toLowerCase().includes(query) : true))
            .slice(0, 8);
    }, [draft, options, selected]);

    const listboxId = `${id}-listbox`;

    const pick = (option) => {
        if (multiple) {
            if (maxReached || selected.some((item) => item.toLowerCase() === option.toLowerCase())) return;
            onChange([...selected, option]);
        } else {
            onChange(option);
            setOpen(false);
        }
        setDraft('');
    };

    const remove = (option) => {
        if (multiple) onChange(selected.filter((item) => item !== option));
        else onChange('');
    };

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
                <Label htmlFor={id}>
                    {label}
                    {required ? <span className="ml-0.5 text-accent" aria-hidden="true">*</span> : null}
                </Label>
                {multiple ? (
                    <span className="text-[11px] font-medium text-muted-foreground">
                        {selected.length}/{max} selected
                    </span>
                ) : null}
            </div>

            <div
                ref={containerRef}
                className="relative"
                onBlur={(event) => {
                    if (!containerRef.current?.contains(event.relatedTarget)) setOpen(false);
                }}
            >
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                    id={id}
                    type="text"
                    value={draft}
                    onChange={(event) => {
                        setDraft(event.target.value);
                        setOpen(true);
                    }}
                    onFocus={() => setOpen(true)}
                    onClick={() => setOpen(true)}
                    onKeyDown={(event) => {
                        if (event.key === 'Escape') setOpen(false);
                        if (event.key === 'Enter' && open && suggestions.length > 0) {
                            event.preventDefault();
                            pick(suggestions[0]);
                        }
                        if (event.key === 'Backspace' && !draft && selected.length > 0) {
                            event.preventDefault();
                            remove(selected[selected.length - 1]);
                        }
                    }}
                    placeholder={maxReached ? `Up to ${max} selections` : placeholder}
                    disabled={disabled || maxReached}
                    role="combobox"
                    aria-expanded={open}
                    aria-controls={listboxId}
                    aria-autocomplete="list"
                    aria-haspopup="listbox"
                    className="pl-9 focus-visible:ring-offset-0"
                    autoComplete="off"
                />

                {open && !maxReached ? (
                    <div
                        id={listboxId}
                        role="listbox"
                        aria-label={`${label} suggestions`}
                        className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-border bg-popover p-1.5 shadow-xl shadow-black/10"
                    >
                        {suggestions.length > 0 ? (
                            <ul className="space-y-1">
                                {suggestions.map((option) => (
                                    <li key={option}>
                                        <button
                                            type="button"
                                            role="option"
                                            aria-selected={false}
                                            className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm text-foreground transition-colors hover:!bg-primary/10 hover:!text-primary focus-visible:bg-primary/10 focus-visible:outline-none focus-visible:text-primary"
                                            onMouseDown={(event) => event.preventDefault()}
                                            onClick={() => pick(option)}
                                        >
                                            <span className="min-w-0 truncate">{option}</span>
                                            <Check className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="px-3 py-3 text-center text-sm text-muted-foreground">No matches — pick from the list.</p>
                        )}
                    </div>
                ) : null}
            </div>

            {selected.length > 0 ? (
                <div className="flex flex-wrap gap-1.5" aria-label={`Selected ${label.toLowerCase()}`}>
                    {selected.map((item) => (
                        <span
                            key={item}
                            className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 py-1 pl-3 pr-1.5 text-xs font-medium text-primary"
                        >
                            <span className="truncate">{item}</span>
                            <button
                                type="button"
                                onClick={() => remove(item)}
                                className={cn(
                                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-primary transition-colors',
                                    'hover:!bg-primary hover:!text-primary-foreground',
                                )}
                                aria-label={`Remove ${item}`}
                            >
                                <X className="h-3 w-3" aria-hidden="true" />
                            </button>
                        </span>
                    ))}
                </div>
            ) : null}

            {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
        </div>
    );
};

SearchSelect.propTypes = {
    id: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    placeholder: PropTypes.string,
    options: PropTypes.arrayOf(PropTypes.string).isRequired,
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),
    onChange: PropTypes.func.isRequired,
    multiple: PropTypes.bool,
    max: PropTypes.number,
    hint: PropTypes.string,
    required: PropTypes.bool,
    disabled: PropTypes.bool,
};

export default SearchSelect;
