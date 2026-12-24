import { formatKda, formatNumber, formatPercent } from "@/lib/format";
import { MIN_GROUP_GAMES, type PerformanceGroup } from "@/lib/metrics/performance";

const HEADERS = ["Games", "Win rate", "KDA", "CS/min"];

/** Win rate, KDA and CS/min per group (role or match length). */
export function BreakdownTable<K extends string>({
  caption,
  heading,
  groups,
  labelOf,
}: {
  caption: string;
  heading: string;
  groups: PerformanceGroup<K>[];
  labelOf: (key: K) => string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm tabular-nums">
        <caption className="sr-only">{caption}</caption>
        <thead className="text-xs text-muted">
          <tr>
            <th scope="col" className="py-1.5 pr-3 font-medium">
              {heading}
            </th>
            {HEADERS.map((header) => (
              <th key={header} scope="col" className="py-1.5 pr-3 text-right font-medium">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {groups.map(({ key, metrics, lowSample }) => (
            <tr key={key} className="border-t border-line">
              <th scope="row" className="py-1.5 pr-3 font-normal">
                {labelOf(key)}{" "}
                {lowSample && (
                  <span
                    className="ml-1 whitespace-nowrap text-xs text-warn"
                    title={`Fewer than ${MIN_GROUP_GAMES} games`}
                  >
                    Low sample
                  </span>
                )}
              </th>
              <td className="py-1.5 pr-3 text-right">{metrics.matches}</td>
              <td className="py-1.5 pr-3 text-right">{formatPercent(metrics.winRate)}</td>
              <td className="py-1.5 pr-3 text-right">
                {formatKda(metrics.kda, metrics.totalDeaths)}
              </td>
              <td className="py-1.5 pr-3 text-right">{formatNumber(metrics.csPerMin)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
