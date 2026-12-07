import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { neonConfig } from "@neondatabase/serverless";

const globalForNeon = globalThis as unknown as {
  __chichiNeonConfigured?: boolean;
  __chichiNeonHttpsAgent?: https.Agent;
  __chichiNeonHttpAgent?: http.Agent;
};

function getHttpsAgent(): https.Agent {
  if (!globalForNeon.__chichiNeonHttpsAgent) {
    globalForNeon.__chichiNeonHttpsAgent = new https.Agent({
      keepAlive: true,
      keepAliveMsecs: 30_000,
      maxSockets: 8,
      family: 4,
    });
  }
  return globalForNeon.__chichiNeonHttpsAgent;
}

function getHttpAgent(): http.Agent {
  if (!globalForNeon.__chichiNeonHttpAgent) {
    globalForNeon.__chichiNeonHttpAgent = new http.Agent({
      keepAlive: true,
      keepAliveMsecs: 30_000,
      maxSockets: 8,
      family: 4,
    });
  }
  return globalForNeon.__chichiNeonHttpAgent;
}

function normalizeHeaders(headersInit?: HeadersInit): Record<string, string> {
  const out: Record<string, string> = {};
  if (!headersInit) return out;
  if (headersInit instanceof Headers) {
    headersInit.forEach((value, key) => {
      out[key] = value;
    });
  } else if (Array.isArray(headersInit)) {
    for (const [key, value] of headersInit) {
      out[key] = value;
    }
  } else {
    for (const [key, value] of Object.entries(headersInit)) {
      if (value !== undefined) out[key] = value;
    }
  }
  return out;
}

async function bodyToBuffer(body: BodyInit | null | undefined): Promise<Buffer | undefined> {
  if (body == null) return undefined;
  if (typeof body === "string") return Buffer.from(body);
  if (body instanceof ArrayBuffer) return Buffer.from(body);
  if (ArrayBuffer.isView(body)) {
    return Buffer.from(body.buffer, body.byteOffset, body.byteLength);
  }
  if (body instanceof URLSearchParams) return Buffer.from(body.toString());
  if (body instanceof Blob) return Buffer.from(await body.arrayBuffer());
  return Buffer.from(String(body));
}

function resetAgents(): void {
  if (globalForNeon.__chichiNeonHttpsAgent) {
    globalForNeon.__chichiNeonHttpsAgent.destroy();
    globalForNeon.__chichiNeonHttpsAgent = undefined;
  }
  if (globalForNeon.__chichiNeonHttpAgent) {
    globalForNeon.__chichiNeonHttpAgent.destroy();
    globalForNeon.__chichiNeonHttpAgent = undefined;
  }
}

async function ipv4FetchOnce(
  input: Parameters<typeof fetch>[0],
  init: Parameters<typeof fetch>[1] | undefined,
  timeoutMs: number,
  useKeepAlivePool: boolean
): Promise<Response> {
  const url =
    typeof input === "string" ? new URL(input) : input instanceof URL ? input : new URL(input.url);
  const isHttps = url.protocol === "https:";
  const headers = normalizeHeaders(init?.headers);
  const bodyBuf = await bodyToBuffer(init?.body);
  if (bodyBuf && !headers["content-length"] && !headers["Content-Length"]) {
    headers["content-length"] = String(bodyBuf.byteLength);
  }

  return new Promise<Response>((resolve, reject) => {
    const req = (isHttps ? https : http).request(
      {
        protocol: url.protocol,
        hostname: url.hostname,
        port: url.port || (isHttps ? 443 : 80),
        path: `${url.pathname}${url.search}`,
        method: init?.method || "GET",
        headers,
        agent: useKeepAlivePool ? (isHttps ? getHttpsAgent() : getHttpAgent()) : false,
        family: 4,
        timeout: timeoutMs,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer | string) => {
          chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
        });
        res.on("end", () => {
          const respHeaders = new Headers();
          for (const [key, value] of Object.entries(res.headers)) {
            if (Array.isArray(value)) {
              for (const v of value) respHeaders.append(key, v);
            } else if (value !== undefined) {
              respHeaders.set(key, value);
            }
          }
          const status = res.statusCode ?? 200;
          const payload = status === 204 || status === 304 ? null : Buffer.concat(chunks);
          resolve(
            new Response(payload, {
              status,
              statusText: res.statusMessage || "",
              headers: respHeaders,
            })
          );
        });
        res.on("error", reject);
      }
    );

    const onAbort = () => {
      req.destroy(new Error("Request aborted"));
    };
    if (init?.signal) {
      if (init.signal.aborted) {
        req.destroy(new Error("Request aborted"));
        return;
      }
      init.signal.addEventListener("abort", onAbort, { once: true });
    }

    req.on("timeout", () => {
      req.destroy(new Error(`Neon HTTPS request timeout (${timeoutMs}ms)`));
    });
    req.on("error", (err) => {
      init?.signal?.removeEventListener("abort", onAbort);
      reject(err);
    });
    req.on("close", () => {
      init?.signal?.removeEventListener("abort", onAbort);
    });

    if (bodyBuf) req.write(bodyBuf);
    req.end();
  });
}

function isWriteSqlBody(body: BodyInit | null | undefined): boolean {
  if (typeof body !== "string") return false;
  return /\b(insert\s+into|update\s+|delete\s+from)\b/i.test(body);
}

function isPreCommitTransportError(err: unknown): boolean {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code)
      : "";
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    code === "ECONNRESET" ||
    code === "ECONNREFUSED" ||
    code === "EPIPE" ||
    code === "ENOTFOUND" ||
    code === "EAI_AGAIN" ||
    msg.includes("socket hang up") ||
    msg.includes("econnreset")
  );
}

const ipv4NeonFetch: NonNullable<typeof neonConfig.fetchFunction> = async (
  input: Parameters<typeof fetch>[0],
  init?: Parameters<typeof fetch>[1]
) => {
  const isWrite = isWriteSqlBody(init?.body);
  const delaysMs = [200, 500, 1000];
  let lastError: unknown;

  for (let attempt = 0; attempt <= delaysMs.length; attempt++) {
    // Allow generous time for Neon Free Tier scale-to-zero cold compute wake (~5-10s)
    // so an INSERT/UPDATE is never aborted mid-commit and falsely retried.
    const timeoutMs = isWrite ? 22_000 : attempt === 0 ? 14_000 : 18_000;
    const useKeepAlivePool = attempt === 0;
    try {
      return await ipv4FetchOnce(input, init, timeoutMs, useKeepAlivePool);
    } catch (err) {
      lastError = err;
      if (attempt === 0) {
        // Evict any zombie idle keep-alive sockets so retries open a fresh IPv4 TLS handshake
        resetAgents();
      }
      // Never blindly retry a write after a response timeout (Postgres may already have committed it)
      if (isWrite && !isPreCommitTransportError(err)) {
        throw err;
      }
      if (init?.signal?.aborted || attempt === delaysMs.length) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, delaysMs[attempt]));
    }
  }

  throw lastError;
};

/**
 * Configures Node.js DNS/socket selection and Neon's HTTP transport to use a
 * persistent IPv4-only keep-alive agent. This prevents Node.js 24 undici
 * IPv6/Happy-Eyeballs `UND_ERR_CONNECT_TIMEOUT` stalls and reuses warm TLS sockets.
 */
export function configureNeonNetworking(): void {
  if (!globalForNeon.__chichiNeonConfigured) {
    globalForNeon.__chichiNeonConfigured = true;
    dns.setDefaultResultOrder("ipv4first");
    if (typeof net.setDefaultAutoSelectFamily === "function") {
      net.setDefaultAutoSelectFamily(false);
    }
  }

  // Always bind fetchFunction unconditionally so every bundled module realm uses IPv4 keep-alive
  neonConfig.fetchFunction = ipv4NeonFetch;
}

configureNeonNetworking();
