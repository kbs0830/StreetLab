"use client";

import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { computeModeEfficiency } from "@/domain/compare";
import { buildShareQuery } from "@/domain/deep-link";
import { ADULT_WALK_SPEED_MPS, SENIOR_WALK_SPEED_MPS } from "@/domain/metrics";
import { hasCustomParams, type ModelParams } from "@/domain/model-params";
import { encodeQr } from "@/domain/qr";
import { sitePath } from "@/app/site";
import { RULE_LIST } from "@/domain/rules";
import type { StreetDesign, StreetMetrics } from "@/domain/types";
import { useT } from "@/i18n/context";
import { diagnosticText } from "@/i18n/diagnostic";
import { displayName } from "@/i18n/names";
import type { Dict } from "@/i18n/zh";
import { StreetCrossSectionSvg } from "./StreetCrossSectionSvg";

interface ReportSide {
  design: StreetDesign;
  metrics: StreetMetrics;
}

interface PrintReportProps {
  before: ReportSide & { id: string };
  after: ReportSide;
  modelParams: ModelParams;
}

function segmentList(t: Dict, design: StreetDesign): string {
  return design.segments
    .map((seg) => `${t.segments[seg.kind].name} ${seg.widthM} m`)
    .join(t.report.listJoin);
}

/** 與 docs/MODEL.md §0 相同的一手／次級來源；標題在字典 report.sources，順序一致 */
const SOURCE_LINKS = [
  "https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0070156",
  "https://myway.nlma.gov.tw/upload/sd/1644996298RIv8e-1.pdf",
  "https://law.moj.gov.tw/LawClass/LawAll.aspx?PCode=K0040014",
  "https://thcs.iot.gov.tw/DownloadCenter.aspx",
  "https://www.mvdis.gov.tw/webMvdisLaw/LawContent.aspx?LawID=I0034002",
];

export function PrintReport(props: PrintReportProps) {
  // 只有要列印時才放進頁面，平常不多出一份文字與圖
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const show = () => flushSync(() => setMounted(true));
    window.addEventListener("beforeprint", show);
    return () => window.removeEventListener("beforeprint", show);
  }, []);
  return mounted ? <ReportBody {...props} /> : null;
}

function ReportBody({ before, after, modelParams }: PrintReportProps) {
  const t = useT();
  const r = t.report;
  const n = (value: number) => value.toLocaleString(t.locale);
  const sides = [
    { key: "before", badge: r.before, ...before },
    { key: "after", badge: r.after, ...after },
  ];
  const url = `${window.location.origin}${sitePath(t.home)}?${buildShareQuery(after.design, before)}`;
  const qr = encodeQr(url);
  const date = new Date().toLocaleDateString(t.locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const efficiency = sides.map((side) =>
    computeModeEfficiency(side.design.segments, side.metrics),
  );
  const usedKinds = [
    ...new Set(sides.flatMap((side) => side.design.segments.map((seg) => seg.kind))),
  ];

  const crossingRows: [string, (m: StreetMetrics) => string][] = [
    [r.maxCrossing, (m) => `${m.maxContinuousCrossingM} m`],
    [r.adult(ADULT_WALK_SPEED_MPS.toFixed(1)), (m) => r.seconds(m.crossingTimeAdultS)],
    [r.senior(SENIOR_WALK_SPEED_MPS), (m) => r.seconds(m.crossingTimeSeniorS)],
    [r.refuge, (m) => (m.hasRefugeIsland ? r.yes : r.no)],
    ...(["left", "right"] as const).map((side): [string, (m: StreetMetrics) => string] => [
      r.sideRow(side),
      (m) => {
        const s = m.sides[side];
        return r.sideValue(s.widthM, s.effectiveWidthM, s.los);
      },
    ]),
  ];

  return (
    <article data-print-report className="print-report hidden print:block">
      <header>
        <p className="report-kicker">{r.kicker}</p>
        <h1>{r.title}</h1>
        <p>{r.subtitle(displayName(t, after.design.name), after.design.rowWidthM, date)}</p>
      </header>

      {sides.map((side) => (
        <section key={side.key} className="report-block">
          <h2>
            {r.sideTitle(side.badge, displayName(t, side.design.name), side.design.rowWidthM)}
          </h2>
          <StreetCrossSectionSvg design={side.design} />
          <p className="report-note">{r.leftToRight(segmentList(t, side.design))}</p>
        </section>
      ))}

      <section className="report-block">
        <h2>{r.capacityHeading}</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">{r.mode}</th>
              <th scope="col">{r.beforeWidth}</th>
              <th scope="col">{r.beforeCapacity}</th>
              <th scope="col">{r.afterWidth}</th>
              <th scope="col">{r.afterCapacity}</th>
            </tr>
          </thead>
          <tbody>
            {efficiency[1]!.map((row, i) => (
              <tr key={row.group}>
                <th scope="row">{t.metrics.modes[row.group]}</th>
                <td>{efficiency[0]![i]!.widthM} m</td>
                <td>{n(efficiency[0]![i]!.capacityPph)}</td>
                <td>{row.widthM} m</td>
                <td>{n(row.capacityPph)}</td>
              </tr>
            ))}
            <tr className="report-total">
              <th scope="row">{r.total}</th>
              <td>{before.metrics.usedWidthM} m</td>
              <td>{n(before.metrics.capacityPph.total)}</td>
              <td>{after.metrics.usedWidthM} m</td>
              <td>{n(after.metrics.capacityPph.total)}</td>
            </tr>
            <tr>
              <th scope="row">{r.peak}</th>
              <td />
              <td>{n(before.metrics.peakDirectionPphpd)}</td>
              <td />
              <td>{n(after.metrics.peakDirectionPphpd)}</td>
            </tr>
          </tbody>
        </table>
        <p className="report-note">
          {r.capacityNote}
        </p>
      </section>

      <section className="report-block">
        <h2>{r.crossingHeading}</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">{r.item}</th>
              <th scope="col">{r.beforeShort}</th>
              <th scope="col">{r.afterShort}</th>
            </tr>
          </thead>
          <tbody>
            {crossingRows.map(([label, value]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{value(before.metrics)}</td>
                <td>{value(after.metrics)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="report-note">
          {r.demand(n(modelParams.peakPedFlowPph))}
        </p>
        {hasCustomParams(modelParams) && (
          <p className="report-note">{r.customParams(modelParams)}</p>
        )}
      </section>

      {sides.map((side) => (
        <section key={side.key}>
          <h2>{r.diagnosticsHeading(side.badge)}</h2>
          {side.metrics.diagnostics.length === 0 && <p>{r.noDiagnostics}</p>}
          <ul>
            {side.metrics.diagnostics.map((d) => {
              const rule = RULE_LIST.find((item) => item.id === d.id);
              const { title, detail } = diagnosticText(t, d);
              return (
                <li key={d.id} className="report-block">
                  <p>
                    <strong>
                      [{r.severity[d.severity]}] {title}
                    </strong>
                  </p>
                  <p>{detail}</p>
                  {rule && (
                    <p className="report-note">
                      {r.basis(
                        // 畫面上的「模型假設」在報告裡一律寫成完整標記
                        rule.status === "assumption" ? t.unverified : t.ruleStatus[rule.status],
                        t.rules[d.id].basis,
                      )}
                      {rule.url && ` ${rule.url}`}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <section className="report-block">
        <h2>{r.formulas}</h2>
        <ul>
          {r.formulaList(modelParams.shyDistanceM).map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      </section>

      <section className="report-block">
        <h2>{r.basesHeading}</h2>
        <ul>
          {usedKinds.map((kind) => {
            const { name, note } = t.segments[kind];
            // 中文備註裡的簡寫補成完整標記
            return (
              <li key={kind}>
                {r.baseLine(name, note.replace(/模型假設(?!（未查證）)/g, t.unverified))}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="report-block">
        <h2>{r.sourcesHeading}</h2>
        <ul>
          {SOURCE_LINKS.map((link, i) => (
            <li key={link}>
              {r.sources[i]} <span className="report-url">{link}</span>
            </li>
          ))}
        </ul>
        <p className="report-note">{r.sourcesNote}</p>
      </section>

      <footer className="report-block report-footer">
        {qr && (
          <svg
            viewBox={`0 0 ${qr.size} ${qr.size}`}
            role="img"
            aria-label={r.qrLabel}
            shapeRendering="crispEdges"
            className="report-qr"
          >
            <rect width={qr.size} height={qr.size} fill="#fff" />
            <path d={qr.path} fill="#000" />
          </svg>
        )}
        <div>
          <p>
            <strong>
              {qr ? r.qrScan : r.qrTooLong}
            </strong>
          </p>
          <p className="report-url">{url}</p>
          <p>{t.disclaimer}</p>
        </div>
      </footer>
    </article>
  );
}
