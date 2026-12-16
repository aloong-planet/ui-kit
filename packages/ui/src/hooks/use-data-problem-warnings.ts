import { useEffect, useRef } from "react"
import type { DataProblem } from "../lib/bar-layout"

// The charts spec's failure modes. Each problem is warned about once while the chart is mounted: a render with the same
// data, which an app passes as new arrays, warns no more, nor does Strict Mode running the effect a second time.
function useWarnings(component: string, problems: readonly DataProblem[]) {
  const warned = useRef(new Set<string>())
  useEffect(() => {
    for (const { kind, key, series, amount } of problems) {
      const problem = JSON.stringify(kind === "amount" ? [kind, key, series, String(amount)] : [kind, series])
      if (warned.current.has(problem)) continue
      warned.current.add(problem)
      const datum = `${component}: the datum ${JSON.stringify(key)} has`
      console.warn(
        kind === "amount"
          ? `${datum} the amount ${amount} for the series ${JSON.stringify(series)}, which counts as 0.`
          : `${datum} an amount for ${JSON.stringify(series)}, the id of no series, so it is neither drawn nor counted.`,
      )
    }
  }, [component, problems])
}

// A production build logs nothing: use-value-none-of-options-warning.ts says how the two are told apart
export const useDataProblemWarnings: typeof useWarnings =
  process.env.NODE_ENV !== "production" ? useWarnings : () => undefined
