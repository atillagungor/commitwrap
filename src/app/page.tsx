import { WrappedApp } from "@/components/WrappedApp";

export default function Home() {
  return (
    // Fills the viewport so the card and its share buttons fit without
    // scrolling; the card scales to whatever height remains.
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-1 flex-col items-center gap-3 px-4 py-4">
      <header className="text-center">
        <h1 className="text-2xl font-bold tracking-tight">commitwrap</h1>
        <p className="mt-0.5 text-xs text-zinc-500 [@media(max-height:720px)]:hidden">
          Your GitHub year in review, as a card you can share.
        </p>
      </header>
      <WrappedApp />
    </main>
  );
}
