export function FloatingDecoration() {
  return (
    <div aria-hidden className="relative h-full min-h-[28rem] w-full">
      <div className="absolute top-[4%] right-[-6%] h-52 w-64 rounded-full bg-blaze/12 blur-3xl" />
      <div className="absolute right-[-14%] bottom-[8%] h-56 w-72 rounded-full bg-blaze/10 blur-3xl" />
      <div className="absolute top-[34%] left-[-12%] h-40 w-56 rounded-full bg-blaze/8 blur-3xl" />
    </div>
  );
}
