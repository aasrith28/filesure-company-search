import { useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';
import { MAX_FUZZY_QUERY_LENGTH } from '../utils/searchEngine.ts';

export interface SearchBarProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly onClear: () => void;
  readonly autofillSuggestion?: string | null;
  readonly isFuzzySkippedForLength: boolean;
  readonly exampleQueries: ReadonlyArray<{
    readonly label: string;
    readonly value: string;
  }>;
}

export function SearchBar({
  value,
  onChange,
  onClear,
  autofillSuggestion = null,
  isFuzzySkippedForLength,
  exampleQueries,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const ignoreShortcutSlashRef = useRef(false);
  const shortcutResetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable === true;

      if (
        event.key === '/' &&
        !isEditable &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        event.preventDefault();
        event.stopPropagation();
        ignoreShortcutSlashRef.current = true;
        if (shortcutResetTimerRef.current !== null) {
          window.clearTimeout(shortcutResetTimerRef.current);
        }
        shortcutResetTimerRef.current = window.setTimeout(() => {
          ignoreShortcutSlashRef.current = false;
          shortcutResetTimerRef.current = null;
        }, 150);
        inputRef.current?.focus();
      }
    }

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      if (shortcutResetTimerRef.current !== null) {
        window.clearTimeout(shortcutResetTimerRef.current);
      }
    };
  }, []);

  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const nextValue = event.target.value;
    if (
      ignoreShortcutSlashRef.current &&
      (nextValue === `${value}/` || nextValue === `/${value}`)
    ) {
      ignoreShortcutSlashRef.current = false;
      return;
    }
    onChange(nextValue);
  }

  function handleInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape' && value.length > 0) {
      event.preventDefault();
      onClear();
      return;
    }

    if (autofillSuggestion) {
      if (event.key === 'Tab') {
        event.preventDefault();
        onChange(autofillSuggestion);
        return;
      }

      if (event.key === 'ArrowRight') {
        const input = event.currentTarget;
        const cursorAtEnd =
          input.selectionStart === value.length &&
          input.selectionEnd === value.length;
        if (cursorAtEnd) {
          event.preventDefault();
          onChange(autofillSuggestion);
        }
      }
    }
  }

  const autofillRemainder =
    autofillSuggestion &&
    autofillSuggestion.length > value.length &&
    autofillSuggestion.toLowerCase().startsWith(value.toLowerCase())
      ? autofillSuggestion.slice(value.length)
      : '';

  return (
    <div className="space-y-3">
      <div className="relative rounded-xl bg-white">
        <label htmlFor="company-search-input" className="sr-only">
          Search by company name, former name, or CIN
        </label>
        <Search
          className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-[#5F6570]"
          aria-hidden="true"
        />
        {autofillRemainder && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre rounded-xl border border-transparent py-3.5 pr-12 pl-12 text-base sm:pr-20"
          >
            <span className="invisible">{value}</span>
            <span className="text-[#9AA1AD]">{autofillRemainder}</span>
          </div>
        )}
        <input
          ref={inputRef}
          id="company-search-input"
          type="search"
          value={value}
          onChange={handleInputChange}
          onKeyDown={handleInputKeyDown}
          autoComplete="off"
          spellCheck={false}
          placeholder="Search by company name, former name, or CIN (exact or partial)…"
          className="relative w-full min-w-0 rounded-xl border border-[#D3D7DE] bg-transparent py-3.5 pr-12 pl-12 text-base text-[#2B2D31] shadow-[0_1px_2px_rgba(43,45,49,0.06)] transition placeholder:text-[#6B717C] hover:border-[#B6BCC6] focus:border-[#C8102E] focus:ring-2 focus:ring-[#C8102E]/15 focus:outline-none focus-visible:outline-none sm:pr-20 [&::-webkit-search-cancel-button]:hidden"
        />
        <div className="absolute top-1/2 right-3 flex -translate-y-1/2 items-center gap-2">
          {value.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                onClear();
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#5F6570] transition hover:bg-[#F5F6F8] hover:text-[#2B2D31]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <kbd
              aria-hidden="true"
              className="hidden rounded border border-[#D3D7DE] bg-[#F5F6F8] px-2 py-0.5 font-mono text-xs text-[#5F6570] sm:inline-block"
            >
              /
            </kbd>
          )}
        </div>
      </div>

      {isFuzzySkippedForLength && (
        <p
          role="status"
          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
        >
          Your query is over {MAX_FUZZY_QUERY_LENGTH} characters. Similar-name
          matching is skipped for very long queries — shorten it for spelling-tolerant
          results.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5F6570]">
        <span className="font-medium text-[#43474F]">Try:</span>
        {exampleQueries.map((example) => (
          <button
            key={example.value}
            type="button"
            onClick={() => {
              onChange(example.value);
              inputRef.current?.focus();
            }}
            className="rounded-md border border-[#D3D7DE] bg-white px-2.5 py-1 text-[#2B2D31] transition hover:border-[#2B2D31]/40 hover:bg-[#F5F6F8]"
          >
            {example.label}
          </button>
        ))}
      </div>
    </div>
  );
}
