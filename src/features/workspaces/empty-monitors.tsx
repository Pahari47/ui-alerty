export function EmptyMonitors() {
  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-16">
      <div className="flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-ink/25 px-6 py-16 text-center">
        <h2 className="text-2xl font-semibold text-ink">No monitors yet</h2>
        <p className="mt-3 max-w-md text-base leading-6 text-ink/80">
          Creating a monitor comes next.
        </p>
      </div>
    </section>
  );
}
