export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { configureNeonNetworking } = await import("@/lib/neon-config");
    configureNeonNetworking();
  }
}
