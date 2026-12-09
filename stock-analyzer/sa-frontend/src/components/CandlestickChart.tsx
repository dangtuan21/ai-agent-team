import { useEffect, useRef } from "react"
import { createChart, ColorType } from "lightweight-charts"
import type { Candle } from "../types"
import { useTheme } from "../hooks/useTheme"

interface Props {
  candles: Candle[]
}

export default function CandlestickChart({ candles }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const { theme } = useTheme()

  useEffect(() => {
    if (!containerRef.current || candles.length === 0) return

    const isDark = theme === "dark"
    const bg   = isDark ? "#030712" : "#f9fafb"
    const grid = isDark ? "#1f2937" : "#e5e7eb"
    const text = isDark ? "#9ca3af" : "#6b7280"

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: bg },
        textColor: text,
      },
      grid: {
        vertLines: { color: grid },
        horzLines: { color: grid },
      },
      width: containerRef.current.clientWidth,
      height: 320,
      timeScale: { borderColor: grid },
      rightPriceScale: { borderColor: grid },
      handleScroll: false,
      handleScale: false,
    })

    const series = chart.addCandlestickSeries({
      upColor:         "#22c55e",
      downColor:       "#ef4444",
      borderUpColor:   "#22c55e",
      borderDownColor: "#ef4444",
      wickUpColor:     "#22c55e",
      wickDownColor:   "#ef4444",
    })

    // Normalise times to YYYY-MM-DD, drop bad rows, sort and de-duplicate (lightweight-charts requires
    // strictly ascending times and throws otherwise, which would unmount the whole React tree).
    const seen = new Set<string>()
    const clean = candles
      .map(c => ({ ...c, time: String(c.time).slice(0, 10) }))
      .filter(c => /^\d{4}-\d{2}-\d{2}$/.test(c.time) && !seen.has(c.time) && seen.add(c.time))
      .sort((a, b) => (a.time < b.time ? -1 : 1))
    try {
      series.setData(clean as any)
      chart.timeScale().fitContent()
    } catch (e) {
      console.warn("CandlestickChart: could not render price history", e)
    }

    const ro = new ResizeObserver(() => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth })
      }
    })
    ro.observe(containerRef.current)

    return () => {
      ro.disconnect()
      chart.remove()
    }
  }, [candles, theme])

  if (candles.length === 0) {
    return (
      <div className="h-80 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 flex items-center justify-center mb-4">
        <p className="text-xs text-gray-400 dark:text-gray-600">No price history available</p>
      </div>
    )
  }

  return <div ref={containerRef} className="h-80 rounded-lg overflow-hidden mb-4" />
}
