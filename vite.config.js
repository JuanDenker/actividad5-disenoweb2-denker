import { hostname, networkInterfaces } from 'node:os'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const PUERTO_DEV = 5173
const nombreEquipo = hostname()

// Orígenes locales (nombre del equipo, .local e IPs de red) para que el
// WebSocket de Vite DevTools no los rechace al abrir la app desde la LAN.
const origenesLocales = new Set([
  `http://${nombreEquipo}:${PUERTO_DEV}`,
  `http://${nombreEquipo}.local:${PUERTO_DEV}`,
])

for (const interfaces of Object.values(networkInterfaces())) {
  for (const datos of interfaces ?? []) {
    if (datos.family === 'IPv4' && !datos.internal) {
      origenesLocales.add(`http://${datos.address}:${PUERTO_DEV}`)
    }
  }
}

// https://vite.dev/config/
export default defineConfig({
  server: {
    // Escucha en todas las interfaces para poder abrir la app desde la red local.
    host: '0.0.0.0',
    port: PUERTO_DEV,
    // Vite ya permite localhost y direcciones IP; añadimos el nombre del equipo
    // para que también funcione con http://<nombre-equipo>:5173 y .local.
    allowedHosts: [nombreEquipo, `${nombreEquipo}.local`],
  },
  devtools: {
    allowedOrigins: [...origenesLocales],
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [vue()],
})
