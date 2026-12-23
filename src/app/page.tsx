import { Suspense } from "react";
import { StreetLabApp } from "@/components/StreetLabApp";

export default function HomePage() {
  return (
    <main>
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-6 py-16 text-xs text-(--muted)">
            載入街道斷面實驗室中…
          </div>
        }
      >
        <StreetLabApp />
      </Suspense>
    </main>
  );
}
