type LogLevel = "info" | "warn" | "error";

interface LogContext {
  [key: string]: unknown;
}

function writeLog(level: LogLevel, event: string, context?: LogContext): void {
  const payload = {
    timestamp: new Date().toISOString(),
    level,
    event,
    ...(context ? { context } : {}),
  };

  if (level === "error") {
    console.error(JSON.stringify(payload));
  } else if (level === "warn") {
    console.warn(JSON.stringify(payload));
  } else {
    console.info(JSON.stringify(payload));
  }
}

export const logger = {
  info: (event: string, context?: LogContext) => writeLog("info", event, context),
  warn: (event: string, context?: LogContext) => writeLog("warn", event, context),
  error: (event: string, context?: LogContext) => writeLog("error", event, context),
};
