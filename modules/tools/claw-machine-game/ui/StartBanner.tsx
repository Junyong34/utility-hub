/** 동전이 들어가 기계가 켜지는 동안만 크게 뜬다. */
export function StartBanner({ isShown }: { isShown: boolean }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none absolute inset-x-0 top-1/3 flex justify-center"
    >
      {isShown ? (
        <p className="rounded-3xl bg-[#211712] px-8 py-3 text-5xl font-bold text-[#ffe14d] motion-safe:transition motion-safe:duration-300 motion-safe:starting:scale-50 motion-safe:starting:opacity-0">
          시작!
        </p>
      ) : null}
    </div>
  );
}
