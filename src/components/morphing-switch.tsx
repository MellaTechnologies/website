"use client";

type Props = {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** Labels for the two sides: off on the left, on on the right. */
  offLabel: React.ReactNode;
  onLabel: React.ReactNode;
  className?: string;
  "aria-label"?: string;
};

/**
 * Two-option switch whose highlight morphs across: the leading edge stretches toward
 * the new side first, then the trailing edge catches up (see .morph-switch in globals.css).
 * The labels are drawn twice — under the highlight and clipped inside it — so the text
 * colour flips exactly where the highlight passes.
 */
export function MorphingSwitch({ checked, onCheckedChange, offLabel, onLabel, className = "", ...rest }: Props) {
  const labels = (
    <>
      <span>{offLabel}</span>
      <span>{onLabel}</span>
    </>
  );
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={rest["aria-label"]}
      data-state={checked ? "checked" : "unchecked"}
      onClick={() => onCheckedChange(!checked)}
      className={`morph-switch ${className}`}
    >
      <span className="morph-switch__labels" aria-hidden="true">
        {labels}
      </span>
      <span className="morph-switch__thumb morph-switch__labels" aria-hidden="true">
        {labels}
      </span>
    </button>
  );
}
