/** 하나만 고르는 가로 버튼 묶음. 설정과 동전 개수에 쓴다. */
export function Choices<T extends string | number>({
  label,
  value,
  options,
  hidesLabel = false,
  disabled = false,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; name: string; disabled?: boolean }[];
  /** 자리가 좁은 곳에서는 이름을 화면 낭독기에만 읽어 준다. */
  hidesLabel?: boolean;
  disabled?: boolean;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset disabled={disabled}>
      <legend className={hidesLabel ? 'sr-only' : 'mb-2 text-lg font-bold'}>
        {label}
      </legend>
      <div className="flex rounded-2xl bg-[#ffe3ad] p-1">
        {options.map(option => (
          <label
            key={option.value}
            className="grid h-9 flex-1 cursor-pointer touch-manipulation place-items-center rounded-xl text-sm font-bold has-checked:bg-[#211712] has-checked:text-[#fffaf0] has-focus-visible:outline-3 has-focus-visible:outline-[#c94b00] has-disabled:cursor-default has-disabled:opacity-40 sm:h-11 sm:text-base [@media(orientation:landscape)_and_(max-height:520px)]:h-9"
          >
            <input
              type="radio"
              name={`claw-${label}`}
              checked={option.value === value}
              disabled={option.disabled}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
