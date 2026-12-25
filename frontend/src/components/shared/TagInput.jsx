import { useState } from 'react';
import PropTypes from 'prop-types';
import { Plus, X } from 'lucide-react';
import { Input } from '../ui/input';
import { cn } from '@/lib/utils';

const DEFAULT_MAX_ITEMS = 20;
const DEFAULT_MAX_LENGTH = 60;

const TagInput = ({
    id,
    value = [],
    onChange,
    placeholder = 'Type and press Enter',
    hint,
    suggestions = [],
    maxItems = DEFAULT_MAX_ITEMS,
    maxLength = DEFAULT_MAX_LENGTH,
}) => {
    const [draft, setDraft] = useState('');
    const selected = Array.isArray(value) ? value : [];
    const maxReached = selected.length >= maxItems;
    const overflow = selected.length > maxItems;

    const isSelected = (item) =>
        selected.some((selectedItem) => selectedItem.toLowerCase() === item.toLowerCase());

    const addRawTags = (raw) => {
        const parts = String(raw || '')
            .split(',')
            .map((part) => part.trim().replace(/\s+/g, ' ').slice(0, maxLength))
            .filter(Boolean);
        if (parts.length === 0) return;

        const next = [...selected];
        for (const part of parts) {
            if (next.length >= maxItems) break;
            if (next.some((item) => item.toLowerCase() === part.toLowerCase())) continue;
            next.push(part);
        }
        if (next.length !== selected.length) onChange(next);
        setDraft('');
    };

    const removeTag = (item) => {
        onChange(selected.filter((selectedItem) => selectedItem !== item));
    };

    const availableSuggestions = suggestions
        .filter((suggestion) => !isSelected(suggestion))
        .slice(0, 12);

    return (
        <div className="space-y-2">
            <div
                className={cn(
                    'flex min-h-10 flex-wrap items-center gap-1.5 rounded-md border border-input bg-background px-2 py-1.5 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background',
                    maxReached && 'opacity-80',
                )}
            >
                {selected.map((item, index) => (
                    <span
                        key={`${item}-${index}`}
                        className="inline-flex max-w-full items-center gap-1 rounded-full border border-primary/20 bg-primary/10 py-0.5 pl-2.5 pr-1 text-xs font-medium text-primary"
                    >
                        <span className="truncate">{item}</span>
                        <button
                            type="button"
                            onClick={() => removeTag(item)}
                            className="no-btn-hover flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-primary transition-colors hover:!bg-primary hover:!text-primary-foreground"
                            aria-label={`Remove ${item}`}
                        >
                            <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                    </span>
                ))}
                {!maxReached && (
                    <div className="flex min-w-[140px] flex-1 items-center gap-1">
                        <Input
                            id={id}
                            type="text"
                            value={draft}
                            onChange={(event) => {
                                const next = event.target.value;
                                if (next.includes(',')) addRawTags(next);
                                else setDraft(next);
                            }}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                    event.preventDefault();
                                    addRawTags(draft);
                                } else if (event.key === 'Backspace' && !draft && selected.length > 0) {
                                    event.preventDefault();
                                    removeTag(selected[selected.length - 1]);
                                }
                            }}
                            onBlur={() => {
                                if (draft.trim()) addRawTags(draft);
                            }}
                            placeholder={selected.length === 0 ? placeholder : 'Add more…'}
                            maxLength={maxLength}
                            className="h-7 flex-1 border-0 bg-transparent px-1 py-0 text-sm shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                        />
                        {draft.trim() ? (
                            <button
                                type="button"
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => addRawTags(draft)}
                                className="no-btn-hover inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary transition-colors hover:!bg-primary hover:!text-primary-foreground"
                                aria-label="Add item"
                            >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                        ) : null}
                    </div>
                )}
            </div>

            {availableSuggestions.length > 0 && !maxReached && (
                <div className="flex flex-wrap gap-1.5">
                    {availableSuggestions.map((suggestion) => (
                        <button
                            key={suggestion}
                            type="button"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => addRawTags(suggestion)}
                            className="no-btn-hover inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:!border-primary/40 hover:!bg-primary/10 hover:!text-primary"
                        >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                            {suggestion}
                        </button>
                    ))}
                </div>
            )}

            <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                    {hint || `Type and press Enter or comma to add (up to ${maxItems}).`}
                </p>
                <span
                    className={cn(
                        'shrink-0 text-[11px] font-medium',
                        overflow ? 'text-destructive' : 'text-muted-foreground',
                    )}
                >
                    {selected.length}/{maxItems}
                </span>
            </div>
            {maxReached && (
                <p className="text-xs font-medium text-primary">Maximum {maxItems} items reached.</p>
            )}
        </div>
    );
};

TagInput.propTypes = {
    id: PropTypes.string,
    value: PropTypes.arrayOf(PropTypes.string),
    onChange: PropTypes.func.isRequired,
    placeholder: PropTypes.string,
    hint: PropTypes.string,
    suggestions: PropTypes.arrayOf(PropTypes.string),
    maxItems: PropTypes.number,
    maxLength: PropTypes.number,
};

export default TagInput;
