import { WrappedApp } from "@/components/WrappedApp";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center gap-6 px-4 py-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">commitwrap</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Your GitHub year in review, as a card you can share.
        </p>
      </div>
      <WrappedApp />
    </main>
  );
}
