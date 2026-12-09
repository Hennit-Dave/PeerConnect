import type { Ref } from 'react';

type DaySwitchProps = {
  ref: Ref<HTMLButtonElement>;
  label: string;
  isOn: boolean;
  isDisabled: boolean;
  onToggle: () => void;
};

/**
 * A track with a sliding thumb. The state is shown by position and colour only; screen readers
 * get it from `aria-checked`. The button itself is the 44 px target around the smaller track.
 */
export function DaySwitch({ ref, label, isOn, isDisabled, onToggle }: DaySwitchProps) {
  return (
    <button
      ref={ref}
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label={`${label} availability`}
      disabled={isDisabled}
      onClick={onToggle}
      className="group inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-button focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
    >
      <span
        aria-hidden="true"
        className={`flex h-6 w-11 items-center rounded-button-pill p-0.5 transition-colors duration-short ease-standard motion-reduce:transition-none ${
          isOn ? 'bg-primary group-hover:brightness-110' : 'bg-outline group-hover:brightness-95'
        }`}
      >
        <span
          className={`size-5 rounded-button-pill bg-surface-container-lowest shadow-card transition-transform duration-short ease-standard motion-reduce:transition-none ${
            isOn ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </span>
    </button>
  );
}
