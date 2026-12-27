import { BadRequestException, type INestApplication } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { getConnectionToken } from "@nestjs/mongoose";
import { createZodValidationPipe } from "nestjs-zod";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { Connection } from "mongoose";
import { AppModule } from "./app.module";
import { seedDemo } from "./seed";
import { startDatabase } from "./runtime";
import { RecordGuard } from "./common/record.guard";

export function configure(app: INestApplication, db: Connection) {
  const allowed = ["http://127.0.0.1:5173", "http://localhost:5173"];
  app.use(helmet());
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader("Cache-Control", "no-store");
    if (req.headers.origin && !allowed.includes(req.headers.origin))
      return res.sendStatus(403);
    return next();
  });
  app.enableCors({
    origin: allowed,
    credentials: false,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  });
  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: 300,
      standardHeaders: "draft-7",
      legacyHeaders: false,
    }),
  );
  app.use(
    "/auth/login",
    rateLimit({
      windowMs: 60_000,
      limit: 10,
      skipSuccessfulRequests: true,
      legacyHeaders: false,
    }),
  );
  app.use(express.json({ limit: "64kb" }));
  const SafeValidationPipe = createZodValidationPipe({
    createValidationException: () =>
      new BadRequestException("Check the required fields and their formats."),
  });
  const validator = new SafeValidationPipe();
  app.useGlobalPipes({
    async transform(
      input: unknown,
      metadata: import("@nestjs/common").ArgumentMetadata,
    ) {
      const result: unknown = await validator.transform(input, metadata);
      // Zod 4 applies defaults inside optional keys. PATCH must leave omitted
      // properties (especially active, status and balances) unchanged.
      if (
        metadata.type === "body" &&
        metadata.metatype?.name.startsWith("Update") &&
        input &&
        typeof input === "object" &&
        result &&
        typeof result === "object"
      ) {
        return Object.fromEntries(
          Object.entries(result).filter(([k]) => Object.hasOwn(input, k)),
        );
      }
      return result;
    },
  });
  app.useGlobalInterceptors(new RecordGuard(db));
}

export async function createDemo(password: string) {
  const stop = await startDatabase();
  let app: INestApplication | undefined;
  try {
    app = await NestFactory.create(AppModule, {
      bodyParser: false,
      logger: false,
      abortOnError: false,
    });
    const db = app.get<Connection>(getConnectionToken());
    configure(app, db);
    await seedDemo(db, password);
    await app.init();
    const running = app;
    return {
      app: running,
      db,
      close: async () => {
        try {
          await running.close();
        } finally {
          await stop();
        }
      },
    };
  } catch (error) {
    try {
      await app?.close();
    } finally {
      await stop();
    }
    throw error;
  }
}
