import { WrappedPreview } from "@/components/WrappedPreview";
import { MOCK_STATS } from "@/lib/mock";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 p-8">
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-tight">commitwrap</h1>
        <p className="mt-2 text-sm text-zinc-500">
          Preview with sample data. Live GitHub stats are coming next.
        </p>
      </div>
      <WrappedPreview stats={MOCK_STATS} />
    </main>
  );
}
