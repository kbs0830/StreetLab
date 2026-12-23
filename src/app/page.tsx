import { SEGMENT_CATALOG } from "@/domain/catalog";
import { evaluateStreet } from "@/domain/metrics";
import { STREET_PRESETS } from "@/domain/presets";

export default function HomePage() {
  const before = STREET_PRESETS[0]!;
  const after = STREET_PRESETS[1]!;
  const beforeMetrics = evaluateStreet(before.design);
  const afterMetrics = evaluateStreet(after.design);

  return (
    <main className="mx-auto max-w-5xl px-6 py-12 space-y-10">
      <header className="space-y-3 border-b border-(--border) pb-8">
        <p className="font-mono text-xs tracking-wider text-(--muted) uppercase">
          StreetLab · MVP v0.1 Scaffold
        </p>
        <h1 className="text-3xl font-medium tracking-tight">
          台灣人本街道斷面實驗室
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-(--muted)">
          同一條 20 公尺都市道路，重新分配路權後的空間運人效率（PPHPD）與行人過街安全對照。完整拖曳編輯器與 URL 分享功能開發中。
        </p>
      </header>

      <section className="grid gap-6 md:grid-cols-2">
        {[
          { preset: before, metrics: beforeMetrics },
          { preset: after, metrics: afterMetrics },
        ].map(({ preset, metrics }) => (
          <article
            key={preset.id}
            className="rounded-sm border border-(--border) bg-(--surface) p-6 space-y-4"
          >
            <div>
              <h2 className="text-lg font-medium">{preset.label}</h2>
              <p className="mt-1 text-xs leading-relaxed text-(--muted)">
                {preset.summary}
              </p>
            </div>

            <div className="flex h-14 w-full overflow-hidden rounded-sm border border-(--field-border) bg-(--bg)">
              {preset.design.segments.map((seg) => {
                const spec = SEGMENT_CATALOG[seg.kind];
                const pct = (seg.widthM / preset.design.rowWidthM) * 100;
                return (
                  <div
                    key={seg.id}
                    style={{ width: `${pct}%` }}
                    title={`${spec.zh} ${seg.widthM}m`}
                    className="flex flex-col items-center justify-center border-r border-(--border) px-0.5 text-[10px] last:border-r-0"
                  >
                    <span className="truncate font-medium">{spec.code}</span>
                    <span className="font-mono text-(--muted)">{seg.widthM}</span>
                  </div>
                );
              })}
            </div>

            <dl className="grid grid-cols-3 gap-3 text-xs">
              <div className="rounded-sm border border-(--border) bg-(--bg) p-3">
                <dt className="text-(--muted)">估算總運人量</dt>
                <dd className="mt-1 font-mono text-base font-medium text-(--accent)">
                  {metrics.capacityPphpd.total.toLocaleString()}
                </dd>
              </div>
              <div className="rounded-sm border border-(--border) bg-(--bg) p-3">
                <dt className="text-(--muted)">高齡過街時間</dt>
                <dd className="mt-1 font-mono text-base font-medium">
                  {metrics.crossingTimeSeniorS} s
                </dd>
              </div>
              <div className="rounded-sm border border-(--border) bg-(--bg) p-3">
                <dt className="text-(--muted)">行人 LOS</dt>
                <dd className="mt-1 font-mono text-base font-medium">
                  {metrics.pedestrianLos}
                </dd>
              </div>
            </dl>

            {metrics.diagnostics.length > 0 && (
              <ul className="space-y-1.5 text-xs">
                {metrics.diagnostics.map((d) => (
                  <li
                    key={d.id}
                    className="rounded-sm border border-(--border) bg-(--bg) px-3 py-2"
                  >
                    <span className="font-medium text-(--warn)">{d.title}</span>
                    <p className="mt-0.5 text-(--muted)">{d.detail}</p>
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </section>
    </main>
  );
}
