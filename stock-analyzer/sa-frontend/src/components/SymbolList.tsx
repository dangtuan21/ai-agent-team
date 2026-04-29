import type { Analysis } from "../types"

interface Props {
  symbols: string[]
  selected: string | null
  onSelect: (symbol: string) => void
  analyses: Record<string, Analysis>
}

export default function SymbolList({ symbols, selected, onSelect, analyses }: Props) {
  return (
    <div className="w-full h-full bg-white dark:bg-gray-950 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 flex flex-col">
      <div className="px-4 pt-3 pb-2 shrink-0 border-b border-gray-100 dark:border-gray-800">
        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
          Watchlist
        </span>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto py-2">
        {symbols.length === 0 ? (
          <p className="text-xs text-gray-400 dark:text-gray-600 px-4 pt-2">No symbols yet</p>
        ) : (
          symbols.map((sym) => {
            const a = analyses[sym] as any
            const price = a?.price as number | undefined
            const changePct = a?.change_pct as number | undefined
            const isSelected = selected === sym
            return (
              <button
                key={sym}
                onClick={() => onSelect(sym)}
                className={`w-full text-left px-3 py-2.5 transition-colors border-l-2 ${
                  isSelected
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                    : "border-transparent hover:bg-gray-50 dark:hover:bg-gray-900"
                }`}
              >
                <div className={`text-sm font-semibold ${isSelected ? "text-blue-600 dark:text-blue-400" : "text-gray-800 dark:text-gray-200"}`}>
                  {sym}
                </div>
                {price != null && (
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-xs font-mono text-gray-600 dark:text-gray-400">
                      ${price.toFixed(2)}
                    </span>
                    {changePct != null && (
                      <span className={`text-xs font-semibold ${changePct >= 0 ? "text-green-600 dark:text-green-400" : "text-red-500 dark:text-red-400"}`}>
                        {changePct >= 0 ? "+" : ""}{changePct.toFixed(2)}%
                      </span>
                    )}
                  </div>
                )}
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}
