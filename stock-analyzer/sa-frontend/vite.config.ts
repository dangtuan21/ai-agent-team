import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"

export default defineConfig({
  plugins: [react()],
  server: {
    port: 6040,
    proxy: {
      "/api/price-history": "http://localhost:5040",
      "/api": "http://localhost:3040",
      "/socket.io": {
        target: "http://localhost:3040",
        ws: true,
      },
    },
  },
})
