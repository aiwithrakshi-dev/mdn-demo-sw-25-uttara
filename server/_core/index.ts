/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import {startJobs} from "../jobs";
import "dotenv/config";
import express from "express";
import helmet from "helmet";
import { createServer } from "http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerApi } from "../api";
import { registerOAuthRoutes } from "./oauth";
import { publicPlatformScript } from "./publicConfig";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { registerStorageProxy } from "./storageProxy";
import { query } from "../db";

async function startServer() {
  const app = express();
  const server = createServer(app);
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(helmet({
    xFrameOptions:false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", ...(process.env.NODE_ENV === "development" ? ["'unsafe-inline'", "'unsafe-eval'"] : [])],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "blob:"],
        connectSrc: ["'self'", "ws:", "wss:"],
        objectSrc: ["'none'"],
        frameAncestors: ["https://manus.im", "https://*.manus.im", "https://manus.ai", "https://*.manus.ai"],
        baseUri: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  }));
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ limit: "1mb", extended: true }));
  app.get("/health", (_req, res) => res.json({ status: "ok", app: "Uttara" }));
  app.get("/health/ready", async (_req, res, next) => { try { await query("SELECT 1"); res.json({ status: "ready", database: "managed-mysql" }); } catch (error) { next(error); } });
  app.get("/api/health", (_req, res) => res.json({ status: "ok", app: "Uttara" }));
  app.get("/api/platform/config.js", (_req, res) => { res.set("Cache-Control", "no-store").type("application/javascript").send(publicPlatformScript()); });

  registerApi(app);
  registerOAuthRoutes(app);
  registerStorageProxy(app);
  app.use("/api/trpc", createExpressMiddleware({ router: appRouter, createContext }));

  if (process.env.NODE_ENV === "development") await setupVite(app, server);
  else serveStatic(app);

  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const message = error instanceof Error ? error.message : "Request failed";
    console.error("[HTTP]", message);
    if (res.headersSent) return;
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "We couldn't complete that request. Try again." } });
  });

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
  server.on("error", error => { console.error("Server failed:", error.message); process.exit(1); });
  const stopJobs=startJobs();
  const shutdown = () => {
    stopJobs();
    server.close(() => process.exit(0));
    server.closeIdleConnections();
    setTimeout(() => { server.closeAllConnections(); process.exit(0); }, 2000).unref();
  };
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
  server.listen(port, "0.0.0.0", () => console.log(`Uttara listening on port ${port}`));
}

startServer().catch(error => { console.error(error); process.exit(1); });
