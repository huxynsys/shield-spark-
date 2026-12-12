import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { parseServerEnv } from "@/lib/env";

/** Firebase Admin SDK. Server only: it holds the service-account key and bypasses Firestore rules. */
function getAdminApp(): App {
  const existing = getApps()[0];
  if (existing) return existing;
  const env = parseServerEnv(process.env);
  return initializeApp({
    credential: cert({
      projectId: env.FIREBASE_ADMIN_PROJECT_ID,
      clientEmail: env.FIREBASE_ADMIN_CLIENT_EMAIL,
      privateKey: env.FIREBASE_ADMIN_PRIVATE_KEY,
    }),
  });
}

export const getAdminDb = (): Firestore => getFirestore(getAdminApp());
export const getAdminAuth = (): Auth => getAuth(getAdminApp());
