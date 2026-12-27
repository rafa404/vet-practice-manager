import { randomBytes } from "node:crypto";
import { MongoMemoryServer } from "mongodb-memory-server";

let uri: string | undefined;
const ephemeralKey = randomBytes(48);
export const signingKey = () => ephemeralKey;

export function databaseUri(): string {
  if (!uri) throw new Error("The isolated database has not started.");
  return uri;
}

// Each API process gets its own authenticated, disposable loopback database.
// Never trust external connection strings in this training project.
export async function startDatabase() {
  if (uri) throw new Error("A demo is already running");
  const server = await MongoMemoryServer.create({
    binary: { version: "8.3.16" },
    instance: { ip: "127.0.0.1", dbName: "vet_training" },
    auth: {
      enable: true,
      customRootName: "demoRuntime",
      customRootPwd: randomBytes(32).toString("hex"),
    },
  });
  const credentials = server.auth;
  if (!credentials) {
    await server.stop();
    throw new Error("Authentication is required");
  }
  const endpoint = new URL(server.getUri("vet_training"));
  endpoint.username = credentials.customRootName;
  endpoint.password = credentials.customRootPwd;
  endpoint.searchParams.set("authSource", "admin");
  uri = endpoint.href;
  return async () => {
    uri = undefined;
    await server.stop();
  };
}
