/**
 * Starts the development servers of both storefronts side by side:
 * Nuts & Bolts Trade on http://localhost:5173 and Nuts & Bolts Shop on http://localhost:5174.
 *
 * Usage: npm start   (npm run start:trade / npm run start:shop start one storefront only)
 */
import { spawn } from "node:child_process";

for (const app of ["@nb/trade", "@nb/shop"]) {
  // A single command string (not an argument list) runs npm through the shell on every OS.
  spawn(`npm start -w ${app}`, { stdio: "inherit", shell: true }).on("exit", (code) => {
    if (code) process.exitCode = code;
  });
}
