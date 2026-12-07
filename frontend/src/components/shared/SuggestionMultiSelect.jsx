import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { X } from 'lucide-react'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import useApi from '@/hooks/useApi'
import { JOB_API_END_POINT } from '@/utils/constant'
import { cn } from '@/lib/utils'

const MAX_SUGGESTIONS = 5;
const MAX_SELECTED = 5;

const SuggestionMultiSelect = ({
    id,
    label,
    placeholder,
    field,
    value = [],
    onChange,
    resetToken = 0,
    hint,
}) => {
    const api = useApi();
    const [draft, setDraft] = useState('');
    const [suggestions, setSuggestions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [open, setOpen] = useState(false);
    const [failed, setFailed] = useState(false);

    const selected = Array.isArray(value) ? value : [];
    const query = draft.trim();
    const maxReached = selected.length >= MAX_SELECTED;
    const suggestionOpen = open && query.length > 0;
    const suggestionListId = `${id}-suggestions`;

    const isSelected = (item) =>
        selected.some((selectedItem) => selectedItem.toLowerCase() === item.toLowerCase());

    const availableSuggestions = suggestions
        .filter((suggestion) => !isSelected(suggestion))
        .slice(0, MAX_SUGGESTIONS);

    /* Reset unsaved query + suggestions when the parent clears all filters. */
    useEffect(() => {
        if (resetToken === 0) return;
        setDraft('');
        setSuggestions([]);
        setOpen(false);
        setFailed(false);
    }, [resetToken]);

    /* Fetch autocomplete suggestions only; these requests do not filter jobs. */
    useEffect(() => {
        let cancelled = false;

        if (!query || maxReached) {
            setSuggestions([]);
            setLoading(false);
            setFailed(false);
            return undefined;
        }

        const timer = setTimeout(async () => {
            try {
                setLoading(true);
                setFailed(false);
                const res = await api.get(`${JOB_API_END_POINT}/suggestions`, {
                    query: {
                        field,
                        query,
                        limit: MAX_SUGGESTIONS,
                    },
                });

                if (cancelled) return;
                setSuggestions(Array.isArray(res.data.suggestions) ? res.data.suggestions.slice(0, MAX_SUGGESTIONS) : []);
            } catch {
                if (cancelled) return;
                setSuggestions([]);
                setFailed(true);
            } finally {
                if (!cancelled) setLoading(false);
            }
        }, 250);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [api, field, query, maxReached]);

    const addSuggestion = (item) => {
        const suggestion = (item || '').trim();
        if (!suggestion || isSelected(suggestion) || maxReached) return;

        onChange([...selected, suggestion].slice(0, MAX_SELECTED));
        setDraft('');
        setSuggestions([]);
        setFailed(false);
        setOpen(true);
    };

    const removeSuggestion = (item) => {
        onChange(selected.filter((selectedItem) => selectedItem !== item));
    };

    return (
        <div className='space-y-2'>
            <div className='flex items-center justify-between gap-3'>
                <Label htmlFor={id}>{label}</Label>
                {selected.length > 0 && (
                    <span className='text-[11px] font-medium text-muted-foreground'>
                        {selected.length}/{MAX_SELECTED} selected
                    </span>
                )}
            </div>

            <div className='relative'>
                <Input
                    id={id}
                    type="text"
                    value={draft}
                    onChange={(e) => {
                        setDraft(e.target.value);
                        setOpen(true);
                    }}
                    onFocus={() => setOpen(true)}
                    onBlur={() => setOpen(false)}
                    onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                            setOpen(false);
                        } else if (e.key === 'Enter' && availableSuggestions.length > 0 && !maxReached) {
                            e.preventDefault();
                            addSuggestion(availableSuggestions[0]);
                        } else if (e.key === 'Backspace' && !draft && selected.length > 0) {
                            e.preventDefault();
                            removeSuggestion(selected[selected.length - 1]);
                        }
                    }}
                    placeholder={maxReached ? `Up to ${MAX_SELECTED} selections` : placeholder}
                    disabled={maxReached}
                    role="combobox"
                    aria-expanded={suggestionOpen}
                    aria-controls={suggestionListId}
                    aria-autocomplete="list"
                    aria-haspopup="listbox"
                    className="focus-visible:ring-offset-0 focus-visible:ring-0"
                />

                {suggestionOpen && !maxReached && (
                    <div
                        id={suggestionListId}
                        role="listbox"
                        aria-label={`${label} suggestions`}
                        className='absolute left-0 right-0 top-full z-40 mt-1.5 overflow-hidden rounded-xl border border-border bg-popover p-1.5 shadow-xl shadow-black/10'
                    >
                        {loading ? (
                            <p className='px-3 py-3 text-center text-sm text-muted-foreground'>Loading suggestions…</p>
                        ) : failed ? (
                            <p className='px-3 py-3 text-center text-sm text-muted-foreground'>Unable to load suggestions</p>
                        ) : availableSuggestions.length > 0 ? (
                            <ul className='space-y-1'>
                                {availableSuggestions.map((suggestion) => (
                                    <li key={suggestion}>
                                        <button
                                            type="button"
                                            role="option"
                                            aria-selected={false}
                                            className='flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm text-foreground transition-colors hover:!bg-primary/10 hover:!text-primary focus-visible:bg-primary/10 focus-visible:outline-none focus-visible:text-primary'
                                            onMouseDown={(e) => e.preventDefault()}
                                            onClick={() => addSuggestion(suggestion)}
                                        >
                                            <span className='min-w-0 truncate'>{suggestion}</span>
                                            <span className='shrink-0 text-[11px] font-medium text-muted-foreground'>Select</span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className='px-3 py-3 text-center text-sm text-muted-foreground'>No suggestions found</p>
                        )}
                    </div>
                )}
            </div>

            {selected.length > 0 && (
                <div className='flex flex-wrap gap-1.5' aria-label={`Selected ${label.toLowerCase()}`}>
                    {selected.map((item) => (
                        <span
                            key={item}
                            className='inline-flex max-w-full items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 py-1 pl-3 pr-1.5 text-xs font-medium text-primary'
                        >
                            <span className='truncate'>{item}</span>
                            <button
                                type="button"
                                className={cn(
                                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-primary transition-colors hover:!bg-primary hover:!text-primary-foreground',
                                )}
                                onClick={() => removeSuggestion(item)}
                                aria-label={`Remove ${item}`}
                            >
                                <X className='h-3 w-3' aria-hidden="true" />
                            </button>
                        </span>
                    ))}
                </div>
            )}

            <p className='text-xs text-muted-foreground'>
                {hint || `Choose up to ${MAX_SELECTED}; select more than one.`}
            </p>
            {maxReached && <p className='text-xs font-medium text-primary'>Maximum {MAX_SELECTED} selections reached.</p>}
        </div>
    )
}

SuggestionMultiSelect.propTypes = {
    id: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    placeholder: PropTypes.string.isRequired,
    field: PropTypes.oneOf(['profile', 'location']).isRequired,
    value: PropTypes.arrayOf(PropTypes.string).isRequired,
    onChange: PropTypes.func.isRequired,
    resetToken: PropTypes.number,
    hint: PropTypes.string,
}

export default SuggestionMultiSelect
