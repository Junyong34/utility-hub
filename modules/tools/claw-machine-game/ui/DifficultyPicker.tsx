import {
  DIFFICULTIES,
  DIFFICULTY_IDS,
  type DifficultyId,
} from '../domain/difficulty.ts';

/** 판 사이에만 바꿀 수 있다. 바꾸면 인형도 새로 놓인다. */
export function DifficultyPicker({
  value,
  disabled,
  onChange,
}: {
  value: DifficultyId;
  disabled: boolean;
  onChange: (difficulty: DifficultyId) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="난이도"
      className="flex rounded-full bg-[#c94b00] p-1"
    >
      {DIFFICULTY_IDS.map(id => (
        <label
          key={id}
          className="grid h-11 flex-1 cursor-pointer place-items-center rounded-full font-bold text-[#fffaf0] has-checked:bg-[#fff8e7] has-checked:text-[#211712] has-focus-visible:outline-3 has-focus-visible:outline-[#211712]"
        >
          <input
            type="radio"
            name="claw-difficulty"
            checked={id === value}
            disabled={disabled}
            onChange={() => onChange(id)}
            className="sr-only"
          />
          {DIFFICULTIES[id].name}
        </label>
      ))}
    </div>
  );
}
