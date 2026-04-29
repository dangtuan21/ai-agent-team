import { useState } from "react"
import LandingPage from "./pages/LandingPage"
import Home from "./pages/Home"

export default function App() {
  const [initialQuery, setInitialQuery] = useState<string | null>(null)

  if (initialQuery === null) {
    return <LandingPage onStart={(q) => setInitialQuery(q)} />
  }

  return <Home initialQuery={initialQuery} />
}
