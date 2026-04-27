import { Routes, Route } from "react-router-dom"
import Dashboard from "./pages/Dashboard"
import QueryDetail from "./pages/QueryDetail"

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/queries/:id" element={<QueryDetail />} />
    </Routes>
  )
}
