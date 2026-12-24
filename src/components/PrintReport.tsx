"use client";

import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { SEGMENT_CATALOG } from "@/domain/catalog";
import { computeModeEfficiency } from "@/domain/compare";
import { buildShareQuery } from "@/domain/deep-link";
import { DISCLAIMER } from "@/domain/disclaimer";
import { ADULT_WALK_SPEED_MPS, SENIOR_WALK_SPEED_MPS } from "@/domain/metrics";
import { hasCustomParams, type ModelParams } from "@/domain/model-params";
import { encodeQr } from "@/domain/qr";
import { BASE_PATH } from "@/app/site";
import { RULE_LIST } from "@/domain/rules";
import type { DiagnosticSeverity, StreetDesign, StreetMetrics } from "@/domain/types";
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

const SEVERITY: Record<DiagnosticSeverity, string> = {
  error: "錯誤",
  warn: "警告",
  info: "建議",
  pass: "通過",
};

/** 畫面上的「模型假設」在報告裡一律寫成完整標記 */
function statusLabel(status: string): string {
  return status === "模型假設" ? "模型假設（未查證）" : status;
}

const n = (value: number) => value.toLocaleString("en-US");

function segmentList(design: StreetDesign): string {
  return design.segments
    .map((seg) => `${SEGMENT_CATALOG[seg.kind].zh} ${seg.widthM} m`)
    .join("、");
}

/** 與 docs/MODEL.md §0 相同的一手／次級來源 */
const SOURCES = [
  ["《市區道路及附屬工程設計標準》（110-08-11 修正）", "https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0070156"],
  ["《市區道路及附屬工程設計規範》（111-02-10 全文，對照 113、115 年公報修正）", "https://myway.nlma.gov.tw/upload/sd/1644996298RIv8e-1.pdf"],
  ["《道路交通標誌標線號誌設置規則》（115-03-11 修正）", "https://law.moj.gov.tw/LawClass/LawAll.aspx?PCode=K0040014"],
  ["《2022 年臺灣公路容量手冊》第 18、19 章", "https://thcs.iot.gov.tw/DownloadCenter.aspx"],
  ["《劃設消防車輛救災活動空間指導原則》（102 年修正）", "https://www.mvdis.gov.tw/webMvdisLaw/LawContent.aspx?LawID=I0034002"],
] as const;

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
  const sides = [
    { key: "before", badge: "改善前 Before", ...before },
    { key: "after", badge: "改善後 After", ...after },
  ];
  const url = `${window.location.origin}${BASE_PATH || "/"}?${buildShareQuery(after.design, before)}`;
  const qr = encodeQr(url);
  const date = new Date().toLocaleDateString("zh-TW", {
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
    ["單次最大連續穿越距離", (m) => `${m.maxContinuousCrossingM} m`],
    [`一般行人過街（${ADULT_WALK_SPEED_MPS.toFixed(1)} m/s）`, (m) => `${m.crossingTimeAdultS} 秒`],
    [`高齡者過街（${SENIOR_WALK_SPEED_MPS} m/s，模型假設（未查證））`, (m) => `${m.crossingTimeSeniorS} 秒`],
    ["中央庇護島", (m) => (m.hasRefugeIsland ? "有" : "無")],
    ...(["left", "right"] as const).map((side): [string, (m: StreetMetrics) => string] => [
      `${side === "left" ? "左" : "右"}側行人空間（寬／有效寬／LOS）`,
      (m) => {
        const s = m.sides[side];
        return `${s.widthM} m／${s.effectiveWidthM} m／${s.los}`;
      },
    ]),
  ];

  return (
    <article data-print-report className="print-report hidden print:block">
      <header>
        <p className="report-kicker">STREETLAB · 台灣人本街道斷面實驗室 · PINGWEI LI</p>
        <h1>街道斷面評估報告</h1>
        <p>
          {after.design.name}（路權 {after.design.rowWidthM} m） · 列印日期 {date}
        </p>
      </header>

      {sides.map((side) => (
        <section key={side.key} className="report-block">
          <h2>
            {side.badge}：{side.design.name}（{side.design.rowWidthM} m）
          </h2>
          <StreetCrossSectionSvg design={side.design} />
          <p className="report-note">由左至右：{segmentList(side.design)}</p>
        </section>
      ))}

      <section className="report-block">
        <h2>分運具運人容量（人／小時，雙向合計）</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">運具</th>
              <th scope="col">改善前 路寬</th>
              <th scope="col">改善前 運人量</th>
              <th scope="col">改善後 路寬</th>
              <th scope="col">改善後 運人量</th>
            </tr>
          </thead>
          <tbody>
            {efficiency[1]!.map((row, i) => (
              <tr key={row.group}>
                <th scope="row">{row.label}</th>
                <td>{efficiency[0]![i]!.widthM} m</td>
                <td>{n(efficiency[0]![i]!.capacityPph)}</td>
                <td>{row.widthM} m</td>
                <td>{n(row.capacityPph)}</td>
              </tr>
            ))}
            <tr className="report-total">
              <th scope="row">合計</th>
              <td>{before.metrics.usedWidthM} m</td>
              <td>{n(before.metrics.capacityPph.total)}</td>
              <td>{after.metrics.usedWidthM} m</td>
              <td>{n(after.metrics.capacityPph.total)}</td>
            </tr>
            <tr>
              <th scope="row">單向最大（PPHPD）</th>
              <td />
              <td>{n(before.metrics.peakDirectionPphpd)}</td>
              <td />
              <td>{n(after.metrics.peakDirectionPphpd)}</td>
            </tr>
          </tbody>
        </table>
        <p className="report-note">
          運人容量是量級比較用的估算值，基準值含模型假設（未查證），個別狀態見「元件基準出處」。
        </p>
      </section>

      <section className="report-block">
        <h2>行人過街時間與服務水準（LOS）</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">項目</th>
              <th scope="col">改善前</th>
              <th scope="col">改善後</th>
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
          尖峰雙向行人需求 {n(modelParams.peakPedFlowPph)} 人／小時（模型假設（未查證））。
        </p>
        {hasCustomParams(modelParams) && (
          <p className="report-note">
            本報告使用自訂模型參數：小客車乘載 {modelParams.carOccupancy} 人、公車每小時{" "}
            {modelParams.busesPerHour} 班、每班 {modelParams.busLoad} 人、公車停靠損失{" "}
            {modelParams.busStopLossPct}%、尖峰小時係數 {modelParams.peakHourFactor}、側向淨距{" "}
            {modelParams.shyDistanceM} m。分享連結與 QR Code 不含這些參數。
          </p>
        )}
      </section>

      {sides.map((side) => (
        <section key={side.key}>
          <h2>診斷與出處：{side.badge}</h2>
          {side.metrics.diagnostics.length === 0 && <p>沒有觸發任何診斷規則。</p>}
          <ul>
            {side.metrics.diagnostics.map((d) => {
              const rule = RULE_LIST.find((r) => r.id === d.id);
              return (
                <li key={d.id} className="report-block">
                  <p>
                    <strong>
                      [{SEVERITY[d.severity]}] {d.title}
                    </strong>
                  </p>
                  <p>{d.detail}</p>
                  {rule && (
                    <p className="report-note">
                      依據（{statusLabel(rule.status)}）：{rule.basis}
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
        <h2>計算公式</h2>
        <ul>
          <li>過街秒數 = 單次最大連續穿越距離 ÷ 步行速率。</li>
          <li>
            行人流率 vp = 該側需求 ÷ 尖峰小時係數 ÷ 60 ÷ 有效寬度；有效寬度 = 寬度 − 2 ×{" "}
            {modelParams.shyDistanceM} m（側向淨距，模型假設（未查證））。兩側取較差的等級。
          </li>
          <li>LOS 門檻：《2022 年臺灣公路容量手冊》表 19.5 水平步道（商業區）。</li>
          <li>運人容量 = 各元件基準值加總；單向最大（PPHPD）取兩個方向中較大者。</li>
        </ul>
      </section>

      <section className="report-block">
        <h2>元件基準出處</h2>
        <ul>
          {usedKinds.map((kind) => (
            <li key={kind}>
              {SEGMENT_CATALOG[kind].zh}：
              {SEGMENT_CATALOG[kind].sourceNote.replace(/模型假設(?!（未查證）)/g, "模型假設（未查證）")}
            </li>
          ))}
        </ul>
      </section>

      <section className="report-block">
        <h2>文獻出處</h2>
        <ul>
          {SOURCES.map(([title, link]) => (
            <li key={link}>
              {title} <span className="report-url">{link}</span>
            </li>
          ))}
        </ul>
        <p className="report-note">
          完整清冊與次級來源見 https://github.com/kbs0830/StreetLab 的 docs/MODEL.md。
        </p>
      </section>

      <footer className="report-block report-footer">
        {qr && (
          <svg
            viewBox={`0 0 ${qr.size} ${qr.size}`}
            role="img"
            aria-label="這份設計稿分享連結的 QR Code"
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
              {qr ? "掃描 QR Code 可還原這份設計稿" : "網址太長，放不進 QR Code，請用下列網址還原"}
            </strong>
          </p>
          <p className="report-url">{url}</p>
          <p>{DISCLAIMER}</p>
        </div>
      </footer>
    </article>
  );
}
