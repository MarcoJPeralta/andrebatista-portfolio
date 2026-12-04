// A second dev server (Claude's preview, port 3210) that compiles into .next-preview, so it never
// clobbers the .next folder of your own `npm run dev` on port 3000.
import { spawn } from "node:child_process";

const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-p", "3210"], {
  stdio: "inherit",
  env: { ...process.env, NEXT_DIST_DIR: ".next-preview" },
});
child.on("exit", (code) => process.exit(code ?? 0));
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => child.kill(sig));
