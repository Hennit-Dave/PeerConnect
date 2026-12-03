'use client';

import { useId, useState } from 'react';

import { trimField } from '@/lib/text/trim-field';

import { useSubjectSearch } from '../hooks/use-subject-search';
import { normalizeSubjectName } from '../schemas';

type ComboboxSelection = {
  name: string;
  existingSubjectId?: string;
};

type SubjectComboboxProps = {
  userId: string;
  roleLabel: string;
  label?: string;
  existingSubjectIds: ReadonlySet<string>;
  isPending: boolean;
  isDisabled?: boolean;
  onSelect: (selection: ComboboxSelection) => void;
};

type ComboboxOption = {
  key: string;
  label: string;
  name: string;
  existingSubjectId?: string;
};

function getComboboxAnnouncement(params: {
  showPopup: boolean;
  isSearching: boolean;
  isExactAlreadyAdded: boolean;
  exactMatchName?: string;
  roleLabel: string;
  matchCount: number;
  trimmed: string;
}): string {
  if (!params.showPopup) return '';
  if (params.isSearching) return 'Searching subjects…';
  if (params.isExactAlreadyAdded) {
    return `${params.exactMatchName ?? params.trimmed} is already in ${params.roleLabel}.`;
  }
  if (params.matchCount > 0) {
    const noun = params.matchCount === 1 ? 'suggestion' : 'suggestions';
    return `${params.matchCount} ${noun} available.`;
  }
  return `No matching subjects. Press Enter to add ${params.trimmed} as a new subject.`;
}

export function SubjectCombobox({
  userId,
  roleLabel,
  label,
  existingSubjectIds,
  isPending,
  isDisabled = false,
  onSelect,
}: SubjectComboboxProps) {
  const baseId = useId();
  const inputId = `${baseId}-input`;
  const listboxId = `${baseId}-listbox`;

  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const search = useSubjectSearch(userId, query);
  const trimmed = trimField(query);
  const normalized = normalizeSubjectName(query);

  const allMatches = search.data ?? [];
  const exactMatch = allMatches.find((row) => row.normalized_name === normalized);
  const isExactAlreadyAdded = Boolean(exactMatch && existingSubjectIds.has(exactMatch.id));
  const filteredMatches = allMatches.filter((row) => !existingSubjectIds.has(row.id));

  const options: ComboboxOption[] = filteredMatches.map((row) => ({
    key: row.id,
    label: row.name,
    name: row.name,
    existingSubjectId: row.id,
  }));

  if (
    search.isSuccess &&
    !search.isFetching &&
    filteredMatches.length === 0 &&
    normalized &&
    !exactMatch
  ) {
    options.push({
      key: '__create__',
      label: `Add "${trimmed}" as a new subject`,
      name: trimmed,
    });
  }

  const isInputDisabled = isPending || isDisabled;
  const showPopup = !isInputDisabled && isOpen && normalized.length > 0;
  const safeActiveIndex = activeIndex >= options.length ? -1 : activeIndex;
  const activeOptionId =
    showPopup && safeActiveIndex >= 0 ? `${baseId}-opt-${safeActiveIndex}` : undefined;

  function chooseOption(option: ComboboxOption) {
    if (isPending) return;
    onSelect({ name: option.name, existingSubjectId: option.existingSubjectId });
    setQuery('');
    setIsOpen(false);
    setActiveIndex(-1);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!isOpen) setIsOpen(true);
      if (options.length > 0) {
        setActiveIndex((prev) => (prev + 1) % options.length);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) setIsOpen(true);
      if (options.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? options.length - 1 : prev - 1));
      }
      return;
    }

    if (event.key === 'Escape') {
      if (isOpen) {
        event.preventDefault();
        setIsOpen(false);
        setActiveIndex(-1);
      }
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      if (safeActiveIndex >= 0 && options[safeActiveIndex]) {
        chooseOption(options[safeActiveIndex]);
        return;
      }
      if (!normalized || isExactAlreadyAdded || isPending) return;
      if (exactMatch) {
        chooseOption({
          key: exactMatch.id,
          label: exactMatch.name,
          name: exactMatch.name,
          existingSubjectId: exactMatch.id,
        });
        return;
      }
      onSelect({ name: trimmed });
      setQuery('');
      setIsOpen(false);
      setActiveIndex(-1);
    }
  }

  const announcement = getComboboxAnnouncement({
    showPopup,
    isSearching: search.isPending,
    isExactAlreadyAdded,
    exactMatchName: exactMatch?.name,
    roleLabel,
    matchCount: filteredMatches.length,
    trimmed,
  });

  function renderPopupContent() {
    if (search.isPending) {
      return <li className="px-3 py-3 text-sm text-on-surface-variant">Searching…</li>;
    }
    if (search.isError) {
      return <li className="px-3 py-3 text-sm text-error-on-container">{search.error.message}</li>;
    }
    if (isExactAlreadyAdded) {
      return (
        <li className="px-3 py-3 text-sm text-on-surface-variant">Already added to {roleLabel}.</li>
      );
    }
    return options.map((option, index) => {
      const isHighlighted = index === safeActiveIndex;
      return (
        <li
          key={option.key}
          id={`${baseId}-opt-${index}`}
          role="option"
          aria-selected={isHighlighted}
          onMouseDown={(e) => {
            e.preventDefault();
            chooseOption(option);
          }}
          className={`flex min-h-11 cursor-pointer items-center px-3 text-sm text-on-surface ${
            isHighlighted
              ? 'bg-primary-container text-primary-on-container'
              : 'hover:bg-surface-container-high'
          }`}
        >
          {option.label}
        </li>
      );
    });
  }

  return (
    <div className="relative flex flex-col gap-1 text-sm text-on-surface">
      <label htmlFor={inputId} className="font-semibold">
        {label ?? `Add a subject to ${roleLabel}`}
      </label>
      <input
        id={inputId}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showPopup}
        aria-controls={listboxId}
        aria-activedescendant={activeOptionId}
        autoComplete="off"
        disabled={isInputDisabled}
        placeholder="Search or type a subject name…"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setIsOpen(true);
          setActiveIndex(-1);
        }}
        onFocus={() => {
          if (normalized.length > 0) setIsOpen(true);
        }}
        onBlur={() => setIsOpen(false)}
        onKeyDown={handleKeyDown}
        className="min-h-11 w-full rounded-input border border-outline bg-surface-container-lowest px-3 text-base text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:bg-surface-container-high"
      />
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {showPopup ? (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Subject suggestions"
          className="flex flex-col overflow-hidden rounded-card border border-outline-variant bg-surface-container-lowest shadow-card"
        >
          {renderPopupContent()}
        </ul>
      ) : null}
    </div>
  );
}
