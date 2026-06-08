import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const DEFAULT_DEMO_USER_ID = "local-nango-demo-user";
const DEFAULT_DEMO_USER_EMAIL = "local-nango-demo@example.com";
const DEFAULT_DEMO_USER_DISPLAY_NAME = "Local Nango Demo";

function parseArgs(argv) {
  const args = {
    projectDir: ".",
    demoUserId: DEFAULT_DEMO_USER_ID,
    demoUserEmail: DEFAULT_DEMO_USER_EMAIL,
    demoUserDisplayName: DEFAULT_DEMO_USER_DISPLAY_NAME,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const next = argv[index + 1];

    if (arg === "--project-dir") {
      args.projectDir = requireValue(arg, next);
      index += 1;
    } else if (arg === "--secret-key") {
      args.secretKey = requireValue(arg, next);
      index += 1;
    } else if (arg === "--integration-id") {
      args.integrationId = requireValue(arg, next);
      index += 1;
    } else if (arg === "--demo-user-id") {
      args.demoUserId = requireValue(arg, next);
      index += 1;
    } else if (arg === "--demo-user-email") {
      args.demoUserEmail = requireValue(arg, next);
      index += 1;
    } else if (arg === "--demo-user-display-name") {
      args.demoUserDisplayName = requireValue(arg, next);
      index += 1;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (!args.secretKey) throw new Error("Missing --secret-key");
  if (!args.integrationId) throw new Error("Missing --integration-id");

  return args;
}

function requireValue(flag, value) {
  if (!value || value.startsWith("--")) {
    throw new Error(`Missing value for ${flag}`);
  }

  return value;
}

function findAppDir(projectDir) {
  const candidates = [path.join(projectDir, "app"), path.join(projectDir, "src", "app")];
  const appDir = candidates.find((candidate) => fs.existsSync(candidate));

  if (!appDir) {
    throw new Error("Could not find app/ or src/app/ in the project");
  }

  return appDir;
}

function updateLayout(layoutPath) {
  let layout = fs.readFileSync(layoutPath, "utf8");

  layout = layout.replace(/title:\s*"[^"]*"/, 'title: "Nango GitHub Demo"');
  layout = layout.replace(
    /description:\s*"[^"]*"/,
    'description: "Connect GitHub with Nango."',
  );

  fs.writeFileSync(layoutPath, layout);
}

function writeEnv(projectDir, args) {
  const envPath = path.join(projectDir, ".env.local");
  const content = [
    `NANGO_SECRET_KEY=${args.secretKey}`,
    `NANGO_INTEGRATION_ID=${args.integrationId}`,
    `NANGO_DEMO_USER_ID=${args.demoUserId}`,
    `NANGO_DEMO_USER_EMAIL=${args.demoUserEmail}`,
    `NANGO_DEMO_USER_DISPLAY_NAME=${args.demoUserDisplayName}`,
    "",
  ].join("\n");

  fs.writeFileSync(envPath, content);
}

function writeEnvExample(projectDir, args) {
  const envExamplePath = path.join(projectDir, ".env.example");
  const content = [
    "NANGO_SECRET_KEY=replace-with-your-nango-dev-secret-key",
    `NANGO_INTEGRATION_ID=${args.integrationId}`,
    `NANGO_DEMO_USER_ID=${args.demoUserId}`,
    `NANGO_DEMO_USER_EMAIL=${args.demoUserEmail}`,
    `NANGO_DEMO_USER_DISPLAY_NAME=${args.demoUserDisplayName}`,
    "",
  ].join("\n");

  fs.writeFileSync(envExamplePath, content);
}

function ensureEnvIgnored(projectDir) {
  const gitignorePath = path.join(projectDir, ".gitignore");
  let existing = fs.existsSync(gitignorePath)
    ? fs.readFileSync(gitignorePath, "utf8")
    : "";

  if (!/^\.env\*?$/m.test(existing) && !/^\.env\.local$/m.test(existing)) {
    existing = `${existing}${existing.endsWith("\n") || existing.length === 0 ? "" : "\n"}\n# local secrets\n.env*\n`;
  }

  if (!/^!\.env\.example$/m.test(existing)) {
    existing = `${existing}${existing.endsWith("\n") ? "" : "\n"}!.env.example\n`;
  }

  fs.writeFileSync(gitignorePath, existing);
}

function writeNangoModule(projectDir) {
  const libDir = path.join(projectDir, "lib");
  fs.mkdirSync(libDir, { recursive: true });
  fs.writeFileSync(
    path.join(libDir, "nango.ts"),
    `import { Nango } from "@nangohq/node";

const DEFAULT_DEMO_USER_ID = "local-nango-demo-user";

type PlainRecord = Record<string, unknown>;

export type ConnectionDetails = {
  id: number | string;
  connectionId: string;
  integrationId: string;
  provider: string;
  createdAt: string | null;
  updatedAt: string | null;
  lastFetchedAt: string | null;
  credential: {
    type: string;
    expiresAt: string | null;
    scopes: string[];
  };
  tags: Record<string, string>;
  metadata: Record<string, unknown>;
  endUser: {
    id: string | null;
    email: string | null;
    displayName: string | null;
  } | null;
  errors: { type: string; logId: string }[];
};

let nangoClient: Nango | null = null;

export function getNangoEnv() {
  const secretKey = process.env.NANGO_SECRET_KEY ?? process.env.NANGO_SECRET_KEY_DEV;
  const integrationId = process.env.NANGO_INTEGRATION_ID;

  if (!secretKey) {
    throw new Error("Missing NANGO_SECRET_KEY in the local environment.");
  }

  if (!integrationId) {
    throw new Error("Missing NANGO_INTEGRATION_ID in the local environment.");
  }

  return {
    secretKey,
    integrationId,
    demoUserId: process.env.NANGO_DEMO_USER_ID ?? DEFAULT_DEMO_USER_ID,
    demoUserEmail: process.env.NANGO_DEMO_USER_EMAIL,
    demoUserDisplayName: process.env.NANGO_DEMO_USER_DISPLAY_NAME,
  };
}

export function getNangoClient() {
  if (!nangoClient) {
    nangoClient = new Nango({ secretKey: getNangoEnv().secretKey });
  }

  return nangoClient;
}

export async function createGithubConnectSession() {
  const { integrationId, demoUserId, demoUserEmail, demoUserDisplayName } =
    getNangoEnv();
  const { data } = await getNangoClient().createConnectSession({
    allowed_integrations: [integrationId],
    tags: compactStringRecord({
      end_user_id: demoUserId,
      end_user_email: demoUserEmail,
      end_user_display_name: demoUserDisplayName,
    }),
  });

  return {
    sessionToken: data.token,
    connectLink: data.connect_link,
    expiresAt: data.expires_at,
    integrationId,
  };
}

export async function getSafeConnectionDetails(
  connectionId: string,
): Promise<ConnectionDetails> {
  const { integrationId } = getNangoEnv();
  const connection = await getNangoClient().getConnection(
    integrationId,
    connectionId,
  );

  return toConnectionDetails(connection);
}

function toConnectionDetails(connection: unknown): ConnectionDetails {
  const record = asRecord(connection);
  const endUser = asRecord(record?.end_user);

  return {
    id: toStringOrNumber(record?.id),
    connectionId: toString(record?.connection_id),
    integrationId: toString(record?.provider_config_key),
    provider: toString(record?.provider),
    createdAt: toNullableString(record?.created_at),
    updatedAt: toNullableString(record?.updated_at),
    lastFetchedAt: toNullableString(record?.last_fetched_at),
    credential: summarizeCredentials(record?.credentials),
    tags: compactStringRecord(asRecord(record?.tags)),
    metadata: asRecord(record?.metadata) ?? {},
    endUser: endUser
      ? {
          id: toNullableString(endUser.id),
          email: toNullableString(endUser.email),
          displayName: toNullableString(endUser.display_name),
        }
      : null,
    errors: toErrors(record?.errors),
  };
}

function summarizeCredentials(credentials: unknown) {
  const record = asRecord(credentials);
  const raw = asRecord(record?.raw);
  const scopes = toScopes(
    record?.scope ?? record?.scopes ?? raw?.scope ?? raw?.scopes,
  );

  return {
    type: toString(record?.type, "unknown"),
    expiresAt: toNullableString(
      record?.expires_at ??
        record?.expiresAt ??
        raw?.expires_at ??
        raw?.expiresAt,
    ),
    scopes,
  };
}

function asRecord(value: unknown): PlainRecord | null {
  return typeof value === "object" && value !== null
    ? (value as PlainRecord)
    : null;
}

function toString(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function toNullableString(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function toStringOrNumber(value: unknown) {
  return typeof value === "number" || typeof value === "string" ? value : "";
}

function compactStringRecord(value: PlainRecord | null) {
  const result: Record<string, string> = {};

  for (const [key, rawValue] of Object.entries(value ?? {})) {
    if (typeof rawValue === "string" && rawValue.length > 0) {
      result[key] = rawValue;
    }
  }

  return result;
}

function toScopes(value: unknown) {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string");
  }

  if (typeof value === "string") {
    return value
      .split(/[,\\s]+/)
      .map((scope) => scope.trim())
      .filter(Boolean);
  }

  return [];
}

function toErrors(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((item) => {
    const error = asRecord(item);

    return {
      type: toString(error?.type, "unknown"),
      logId: toString(error?.log_id),
    };
  });
}
`,
  );
}

function writeApiRoutes(appDir) {
  const sessionDir = path.join(appDir, "api", "nango", "session");
  const connectionDir = path.join(appDir, "api", "nango", "connection");

  fs.mkdirSync(sessionDir, { recursive: true });
  fs.mkdirSync(connectionDir, { recursive: true });

  fs.writeFileSync(
    path.join(sessionDir, "route.ts"),
    `import { createGithubConnectSession } from "@/lib/nango";

export async function POST() {
  try {
    return Response.json(await createGithubConnectSession());
  } catch (error) {
    return Response.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unable to create session.";
}
`,
  );

  fs.writeFileSync(
    path.join(connectionDir, "route.ts"),
    `import { getSafeConnectionDetails } from "@/lib/nango";
import type { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const connectionId = request.nextUrl.searchParams.get("connectionId");

  if (!connectionId) {
    return Response.json(
      { error: "Missing connectionId query parameter." },
      { status: 400 },
    );
  }

  try {
    return Response.json(await getSafeConnectionDetails(connectionId));
  } catch (error) {
    return Response.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unable to load connection.";
}
`,
  );
}

function writePage(appDir) {
  fs.writeFileSync(
    path.join(appDir, "page.tsx"),
    `"use client";

import Nango from "@nangohq/frontend";
import { useState } from "react";

type SessionResponse = {
  sessionToken: string;
  integrationId: string;
};

type ConnectionDetails = {
  connectionId: string;
  integrationId: string;
  provider: string;
  createdAt: string | null;
  updatedAt: string | null;
  lastFetchedAt: string | null;
  credential: {
    type: string;
    expiresAt: string | null;
    scopes: string[];
  };
  tags: Record<string, string>;
  metadata: Record<string, unknown>;
  endUser: {
    id: string | null;
    email: string | null;
    displayName: string | null;
  } | null;
  errors: { type: string; logId: string }[];
};

type Status = "idle" | "opening" | "waiting" | "loading" | "connected";

export default function Home() {
  const [status, setStatus] = useState<Status>("idle");
  const [connection, setConnection] = useState<ConnectionDetails | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function connectToGithub() {
    setError(null);
    setConnection(null);
    setStatus("opening");

    const nango = new Nango();
    let authFinished = false;
    const connectUI = nango.openConnectUI({
      themeOverride: "dark",
      onEvent: async (event) => {
        if (event.type === "connect") {
          authFinished = true;
          connectUI.close();
          setStatus("loading");

          try {
            setConnection(await loadConnection(event.payload.connectionId));
            setStatus("connected");
          } catch (loadError) {
            setError(getErrorMessage(loadError));
            setStatus("idle");
          }
        }

        if (event.type === "error") {
          authFinished = true;
          connectUI.close();
          setError(event.payload.errorMessage);
          setStatus("idle");
        }

        if (event.type === "close" && !authFinished) {
          setStatus("idle");
        }
      },
    });

    try {
      const session = await createSession();
      connectUI.setSessionToken(session.sessionToken);
      setStatus("waiting");
    } catch (sessionError) {
      connectUI.close();
      setError(getErrorMessage(sessionError));
      setStatus("idle");
    }
  }

  const disabled = status !== "idle" && status !== "connected";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f7f8fb] px-6 py-12 text-[#111827]">
      <div className="flex w-full max-w-xl flex-col items-center gap-8 text-center">
        <button
          type="button"
          onClick={connectToGithub}
          disabled={disabled}
          className="min-h-12 rounded-md bg-[#111827] px-5 text-base font-medium text-white shadow-sm transition hover:bg-[#262f3f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111827] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {status === "opening" || status === "waiting"
            ? "connecting..."
            : "connect to github"}
        </button>

        {status === "loading" ? (
          <p className="text-sm text-[#4b5563]">loading connection...</p>
        ) : null}

        {error ? (
          <p className="max-w-md text-sm text-[#b42318]" role="alert">
            {error}
          </p>
        ) : null}

        {connection ? <ConnectionSummary connection={connection} /> : null}
      </div>
    </main>
  );
}

function ConnectionSummary({
  connection,
}: {
  connection: ConnectionDetails;
}) {
  const rows = [
    ["Connection ID", connection.connectionId],
    ["Integration", connection.integrationId],
    ["Provider", connection.provider],
    ["Credential type", connection.credential.type],
    ["Created", formatDate(connection.createdAt)],
    ["Updated", formatDate(connection.updatedAt)],
    ["Last fetched", formatDate(connection.lastFetchedAt)],
    ["End user", connection.endUser?.displayName ?? connection.endUser?.id ?? ""],
    ["Scopes", connection.credential.scopes.join(", ")],
  ].filter(([, value]) => value);

  return (
    <section className="w-full rounded-lg border border-[#d0d5dd] bg-white p-6 text-left shadow-sm">
      <h1 className="text-xl font-semibold">github connected</h1>
      <dl className="mt-5 grid gap-4">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="grid gap-1 border-b border-[#eaecf0] pb-3 last:border-b-0 last:pb-0 sm:grid-cols-[140px_1fr]"
          >
            <dt className="text-sm font-medium text-[#667085]">{label}</dt>
            <dd className="min-w-0 break-words text-sm text-[#111827]">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      {Object.keys(connection.tags).length > 0 ? (
        <pre className="mt-5 overflow-auto rounded-md bg-[#101828] p-4 text-xs leading-6 text-[#f9fafb]">
          {JSON.stringify(
            {
              tags: connection.tags,
              metadata: connection.metadata,
              errors: connection.errors,
            },
            null,
            2,
          )}
        </pre>
      ) : null}
    </section>
  );
}

async function createSession(): Promise<SessionResponse> {
  const response = await fetch("/api/nango/session", { method: "POST" });

  if (!response.ok) {
    throw new Error(await readError(response, "Unable to create Nango session."));
  }

  return response.json();
}

async function loadConnection(connectionId: string): Promise<ConnectionDetails> {
  const response = await fetch(
    \`/api/nango/connection?connectionId=\${encodeURIComponent(connectionId)}\`,
  );

  if (!response.ok) {
    throw new Error(await readError(response, "Unable to load connection."));
  }

  return response.json();
}

async function readError(response: Response, fallback: string) {
  const body = (await response.json().catch(() => null)) as {
    error?: unknown;
  } | null;

  return typeof body?.error === "string" ? body.error : fallback;
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleString() : "";
}
`,
  );
}

const args = parseArgs(process.argv.slice(2));
const projectDir = path.resolve(args.projectDir);
const appDir = findAppDir(projectDir);
const layoutPath = path.join(appDir, "layout.tsx");

if (!fs.existsSync(layoutPath)) {
  throw new Error(`Missing layout file: ${layoutPath}`);
}

writeEnv(projectDir, args);
writeEnvExample(projectDir, args);
ensureEnvIgnored(projectDir);
writeNangoModule(projectDir);
writeApiRoutes(appDir);
writePage(appDir);
updateLayout(layoutPath);

console.log(`Nango GitHub demo files written in ${projectDir}`);
