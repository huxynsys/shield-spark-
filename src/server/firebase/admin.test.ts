import { beforeEach, describe, expect, it, vi } from "vitest";

const apps: unknown[] = [];
const initializeApp = vi.fn((config: unknown) => {
  const app = { config };
  apps.push(app);
  return app;
});
const cert = vi.fn((value: unknown) => value);

vi.mock("firebase-admin/app", () => ({ cert, getApps: () => apps, initializeApp }));
vi.mock("firebase-admin/firestore", () => ({ getFirestore: (app: unknown) => ({ kind: "db", app }) }));
vi.mock("firebase-admin/auth", () => ({ getAuth: (app: unknown) => ({ kind: "auth", app }) }));

const VALID_ENV = {
  FIREBASE_ADMIN_PROJECT_ID: "demo",
  FIREBASE_ADMIN_CLIENT_EMAIL: "svc@demo.iam.gserviceaccount.com",
  FIREBASE_ADMIN_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\\nabc\\n-----END PRIVATE KEY-----\\n",
};

describe("firebase admin", () => {
  beforeEach(() => {
    apps.length = 0;
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  it("initialises once with the parsed service account and reuses the app", async () => {
    for (const [key, value] of Object.entries(VALID_ENV)) vi.stubEnv(key, value);
    const { getAdminAuth, getAdminDb } = await import("./admin");

    getAdminDb();
    getAdminAuth();

    expect(initializeApp).toHaveBeenCalledTimes(1);
    expect(cert).toHaveBeenCalledWith({
      projectId: "demo",
      clientEmail: "svc@demo.iam.gserviceaccount.com",
      privateKey: "-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----\n",
    });
  });

  it("fails with variable names, not values, when the environment is incomplete", async () => {
    vi.stubEnv("FIREBASE_ADMIN_PROJECT_ID", "");
    vi.stubEnv("FIREBASE_ADMIN_CLIENT_EMAIL", "");
    vi.stubEnv("FIREBASE_ADMIN_PRIVATE_KEY", "");
    const { getAdminDb } = await import("./admin");
    expect(() => getAdminDb()).toThrow(/FIREBASE_ADMIN_PROJECT_ID/);
    expect(initializeApp).not.toHaveBeenCalled();
  });
});
