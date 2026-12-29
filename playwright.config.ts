import { defineConfig } from "@playwright/test";

const PUERTO = Number(process.env.PUERTO ?? 3199);
export default defineConfig({
  testDir: "e2e", fullyParallel: true, forbidOnly: !!process.env.CI, reporter: "list",
  use: { baseURL: `http://localhost:${PUERTO}`, locale: "es-MX", timezoneId: "Asia/Tokyo", trace: "retain-on-failure" },
  // La API se intercepta en cada prueba: esta dirección no existe a propósito.
  webServer: {
    command: "npm run build && npm start", port: PUERTO, timeout: 180_000, reuseExistingServer: false,
    env: { PORT: String(PUERTO), JLPRIME_API_URL: "http://api.invalid", NEXT_PUBLIC_WS_URL: `ws://localhost:${PUERTO}` },
  },
});
