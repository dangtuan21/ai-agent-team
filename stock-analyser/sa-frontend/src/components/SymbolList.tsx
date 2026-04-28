interface Props {
  symbols: string[]
  selected: string | null
  onSelect: (symbol: string) => void
}

export default function SymbolList({ symbols, selected, onSelect }: Props) {
  return (
    <div className="w-44 shrink-0 bg-white dark:bg-gray-950 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 flex flex-col">
      <div className="px-4 pt-3 pb-2 shrink-0 border-b border-gray-100 dark:border-gray-800">
        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
          Symbols Analyzed
        </span>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto py-2">
        {symbols.length === 0 ? (
          <p className="text-xs text-gray-400 dark:text-gray-600 px-4 pt-2">No symbols yet</p>
        ) : (
          symbols.map((sym) => (
            <button
              key={sym}
              onClick={() => onSelect(sym)}
              className={`w-full text-left px-4 py-2 text-sm flex items-center gap-2 transition-colors ${
                selected === sym
                  ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-medium"
                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-900"
              }`}
            >
              {selected === sym && (
                <span className="w-1 h-4 rounded-full bg-blue-500 shrink-0" />
              )}
              <span className={selected === sym ? "" : "pl-3"}>{sym}</span>
            </button>
          ))
        )}
      </div>
    </div>
  )
}
