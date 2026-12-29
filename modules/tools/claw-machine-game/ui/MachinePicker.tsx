import Image from 'next/image';

import { MACHINES, MACHINE_IDS, type MachineId } from '../domain/machines.ts';

/** 기계 세 대를 그림으로 보여 주고 하나를 고르게 한다. */
export function MachinePicker({
  value,
  onChange,
}: {
  value: MachineId;
  onChange: (machine: MachineId) => void;
}) {
  return (
    <fieldset className="text-[#211712]">
      <legend className="mb-2 text-lg font-bold">뽑기 기계</legend>
      <div className="grid grid-cols-3 gap-2">
        {MACHINE_IDS.map(id => (
          <label
            key={id}
            className="cursor-pointer rounded-2xl bg-[#ffe3ad] px-1 pb-2 pt-3 text-center font-bold has-checked:bg-[#211712] has-checked:text-[#fffaf0] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#c94b00]"
          >
            <input
              type="radio"
              name="claw-machine"
              checked={id === value}
              onChange={() => onChange(id)}
              className="sr-only"
            />
            <Image
              src={`/images/claw-machine-game/machines/${id}.webp`}
              alt=""
              width={300}
              height={400}
              unoptimized
              className="mx-auto h-28 w-auto"
            />
            <span className="mt-1 block">{MACHINES[id].name}</span>
          </label>
        ))}
      </div>
      <p aria-live="polite" className="mt-2">
        {MACHINES[value].summary}
      </p>
    </fieldset>
  );
}
