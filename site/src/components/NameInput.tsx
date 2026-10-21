import { useState, useRef, useEffect } from 'react';

const API_URL = 'https://name-popularity-67ugd5bjtq-uc.a.run.app';

interface SuggestionItem {
  name: string;
  total: number;
}

const suggestionCache = new Map<string, SuggestionItem[]>();

function formatCompactCount(count: number): string {
  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(1)}M`;
  }
  if (count >= 10_000) {
    return `${Math.round(count / 1_000)}k`;
  }
  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(1)}k`;
  }
  return count.toLocaleString();
}

interface NameInputProps {
  value: string;
  onChange: (value: string) => void;
  onSelectSuggestion?: (name: string) => void;
  onRemove?: () => void;
  showRemove?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
}

export function NameInput({
  value,
  onChange,
  onSelectSuggestion,
  onRemove,
  showRemove = false,
  placeholder = 'Enter a name',
  autoFocus = false,
}: NameInputProps) {
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (selectedIndex >= 0 && listRef.current) {
      const item = listRef.current.children[selectedIndex] as HTMLElement | undefined;
      item?.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  const fetchSuggestions = async (rawQuery: string) => {
    const q = rawQuery.trim().toLowerCase();
    if (!q) {
      abortRef.current?.abort();
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const cached = suggestionCache.get(q);
    if (cached) {
      setSuggestions(cached);
      setShowSuggestions(cached.length > 0);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch(
        `${API_URL}/suggest?q=${encodeURIComponent(q)}&limit=8`,
        { signal: controller.signal }
      );
      if (!res.ok) return;
      const data: { suggestions?: SuggestionItem[] } = await res.json();
      const items = data.suggestions ?? [];
      suggestionCache.set(q, items);
      setSuggestions(items);
      setShowSuggestions(items.length > 0);
    } catch {
      // Ignore aborted or failed suggestion requests
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);
    setSelectedIndex(-1);
    void fetchSuggestions(newValue);
  };

  const selectSuggestion = (name: string) => {
    abortRef.current?.abort();
    onChange(name);
    setSuggestions([]);
    setShowSuggestions(false);
    setSelectedIndex(-1);
    onSelectSuggestion?.(name);
  };

  const handleClear = () => {
    abortRef.current?.abort();
    onChange('');
    setSuggestions([]);
    setShowSuggestions(false);
    setSelectedIndex(-1);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showSuggestions || suggestions.length === 0) {
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, suggestions.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, -1));
        break;
      case 'Enter':
        if (selectedIndex >= 0 && suggestions[selectedIndex]) {
          e.preventDefault();
          selectSuggestion(suggestions[selectedIndex].name);
        } else {
          setShowSuggestions(false);
        }
        break;
      case 'Escape':
        setShowSuggestions(false);
        break;
    }
  };

  const trimmedLen = value.trim().length;

  return (
    <div ref={containerRef} className="relative flex-1">
      <div className="flex">
        <div className="relative flex-1 flex items-center">
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={() => {
              if (suggestions.length > 0) {
                setShowSuggestions(true);
              }
            }}
            placeholder={placeholder}
            autoFocus={autoFocus}
            className={`w-full pl-4 pr-9 py-2 text-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent ${
              showRemove ? 'rounded-l-md' : 'rounded-md'
            }`}
          />
          {value.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute right-2.5 text-gray-400 hover:text-gray-600 focus:outline-none text-xl leading-none"
              aria-label="Clear input"
              tabIndex={-1}
            >
              &times;
            </button>
          )}
        </div>
        {showRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="px-3 py-2 bg-gray-200 text-gray-600 rounded-r-md hover:bg-gray-300 transition-colors"
            aria-label="Remove name"
          >
            &times;
          </button>
        )}
      </div>

      {showSuggestions && suggestions.length > 0 && (
        <ul
          ref={listRef}
          className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-64 overflow-auto divide-y divide-gray-100"
        >
          {suggestions.map((item, index) => {
            const matchPrefix = item.name.slice(0, trimmedLen);
            const remainder = item.name.slice(trimmedLen);
            return (
              <li
                key={item.name}
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectSuggestion(item.name);
                }}
                onMouseEnter={() => setSelectedIndex(index)}
                className={`px-4 py-2.5 cursor-pointer flex items-center justify-between ${
                  index === selectedIndex
                    ? 'bg-slate-100 text-slate-900'
                    : 'hover:bg-gray-50 text-gray-800'
                }`}
              >
                <span>
                  <strong className="font-semibold text-slate-900">{matchPrefix}</strong>
                  {remainder}
                </span>
                <span className="text-xs text-gray-400 font-medium ml-3">
                  {formatCompactCount(item.total)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
