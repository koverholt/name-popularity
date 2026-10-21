import { useState } from 'react';
import { NameInput } from './NameInput';

function toTitleCase(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

interface NameInputsProps {
  initialNames: string[];
  onSearch: (names: string[]) => void;
}

const MAX_NAMES = 3;

export function NameInputs({ initialNames, onSearch }: NameInputsProps) {
  const [names, setNames] = useState<string[]>(
    initialNames.length > 0 ? initialNames : ['']
  );

  const commitSearch = (candidateNames: string[]) => {
    const validNames = candidateNames
      .filter((n) => n.trim().length > 0)
      .map((n) => toTitleCase(n.trim()));
    if (validNames.length > 0) {
      setNames(validNames);
      const url = new URL(window.location.href);
      url.searchParams.set('names', validNames.join(','));
      url.searchParams.delete('name');
      window.history.pushState({}, '', url.toString());
      onSearch(validNames);
    }
  };

  const updateName = (index: number, value: string) => {
    const newNames = [...names];
    newNames[index] = value;
    setNames(newNames);
  };

  const selectSuggestionAt = (index: number, selectedName: string) => {
    const newNames = [...names];
    newNames[index] = selectedName;
    commitSearch(newNames);
  };

  const addName = () => {
    if (names.length < MAX_NAMES) {
      setNames([...names, '']);
    }
  };

  const removeName = (index: number) => {
    if (names.length > 1) {
      const newNames = names.filter((_, i) => i !== index);
      setNames(newNames);
      commitSearch(newNames);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    commitSearch(names);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="space-y-2">
        {names.map((name, index) => (
          <NameInput
            key={index}
            value={name}
            onChange={(value) => updateName(index, value)}
            onSelectSuggestion={(selected) => selectSuggestionAt(index, selected)}
            onRemove={() => removeName(index)}
            showRemove={names.length > 1}
            placeholder={index === 0 ? 'Enter a name' : 'Compare with...'}
            autoFocus={index === 0}
          />
        ))}
      </div>

      <div className="flex gap-2 flex-wrap">
        {names.length < MAX_NAMES && (
          <button
            type="button"
            onClick={addName}
            className="px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
          >
            + Add name to compare
          </button>
        )}
        <button
          type="submit"
          className="px-6 py-2 text-lg bg-slate-700 text-white rounded-md hover:bg-slate-800 transition-colors"
        >
          Search
        </button>
      </div>
    </form>
  );
}
