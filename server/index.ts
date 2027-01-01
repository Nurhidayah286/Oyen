import 'dotenv/config'; // For ES Modules (most likely if using tsx)
import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

const app = express();
app.use(express.json({limit:"24kb"}));
let busy=0;
app.use("/api", (req,res,next)=>{
  if(busy>=6) return res.sendStatus(429);
  busy++;
  res.once("close",()=>busy--);
  next();
});
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  res.on("finish", () => {
    if (path.startsWith("/api")) {
      log(`${req.method} ${path} ${res.statusCode} in ${Date.now() - start}ms`);
    }
  });

  next();
});

(async () => {
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    log(`Error ${status}: ${message}`);
    res.status(status).json({ message });
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = Number(process.env.PORT || (process.env.REPL_ID ? 5000 : 8000));
  server.listen({
    port,
    host: process.env.HOST || (process.env.REPL_ID ? "0.0.0.0" : "127.0.0.1"),
  }, () => {
    log(`serving on port ${port}`);
  });
})();
