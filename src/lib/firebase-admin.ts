import { getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

let cachedDb: Firestore | null = null;
let initFailed = false;

/**
 * Returns a singleton Firestore instance using Application Default Credentials.
 * On Firebase App Hosting / Cloud Run, credentials are provided automatically.
 * Locally, falls back to null gracefully if ADC is not configured.
 */
export function getFirestoreDb(): Firestore | null {
  if (initFailed) return null;
  if (cachedDb) return cachedDb;

  try {
    if (getApps().length === 0) {
      initializeApp({
        projectId:
          process.env.GOOGLE_CLOUD_PROJECT ||
          process.env.GCLOUD_PROJECT ||
          "dhruv-personal-site",
      });
    }
    cachedDb = getFirestore();
    return cachedDb;
  } catch (err) {
    initFailed = true;
    console.warn("Firestore initialization skipped (ADC unavailable):", err);
    return null;
  }
}
