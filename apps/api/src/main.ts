import { createDemo } from "./bootstrap";

async function start() {
  const password = process.env.DEMO_PASSWORD;
  delete process.env.DEMO_PASSWORD;
  if (
    !password ||
    password.trim().length < 12 ||
    Buffer.byteLength(password) > 72
  ) {
    throw new Error(
      "Choose a fresh local DEMO_PASSWORD, 12 characters to 72 bytes.",
    );
  }
  const demo = await createDemo(password);
  try {
    await demo.app.listen(3000, "127.0.0.1");
    console.log("Local practice demo ready at http://127.0.0.1:3000/health");
    const close = () => {
      void demo.close().then(() => process.exit(0));
    };
    process.once("SIGINT", close);
    process.once("SIGTERM", close);
    if (process.platform === "win32") process.once("SIGBREAK", close);
  } catch (error) {
    await demo.close();
    throw error;
  }
}
void start().catch((error: unknown) => {
  console.error(
    "Local demo failed to start. Check DEMO_PASSWORD, port 3000 and the MongoDB binary.",
    error instanceof Error ? error.name : "Runtime error",
  );
  process.exitCode = 1;
});
