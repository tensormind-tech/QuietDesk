import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import {
  doc,
  getDoc,
  getFirestore,
  serverTimestamp,
  setDoc,
  type Firestore,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;

export function getFirebaseApp(): FirebaseApp | null {
  if (typeof window === "undefined" || !isFirebaseConfigured) return null;
  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }
  return cachedApp;
}

export function getFirebaseAuth(): Auth | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!cachedAuth) {
    cachedAuth = getAuth(app);
  }
  return cachedAuth;
}

export function getFirebaseDb(): Firestore | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!cachedDb) {
    cachedDb = getFirestore(app);
  }
  return cachedDb;
}

export type SkillLevel = "beginner" | "intermediate" | "advanced";

export interface OnboardingPrefs {
  topics: string[];
  level: SkillLevel;
  dailyGoalMinutes?: number;
  completedAt: string;
}

export interface RecentVideoItem {
  videoId: string;
  track: string;
  title: string;
  channel: string;
  watchedAt: string;
}

export interface UserFeedState {
  prefs: OnboardingPrefs | null;
  savedVideoIds: string[];
  recentVideos: RecentVideoItem[];
}

const PREFS_STORAGE_KEY = "quietdesk-onboarding-prefs";
const SAVED_STORAGE_KEY = "quietdesk-saved-videos";
const RECENT_STORAGE_KEY = "quietdesk-recent-videos";

export function readLocalOnboardingPrefs(): OnboardingPrefs | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as OnboardingPrefs) : null;
  } catch {
    return null;
  }
}

export function saveLocalOnboardingPrefs(prefs: OnboardingPrefs) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {}
}

export function readLocalSavedVideos(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SAVED_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function writeLocalSavedVideos(ids: string[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(ids));
  } catch {}
}

export function readLocalRecentVideos(): RecentVideoItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as RecentVideoItem[]) : [];
  } catch {
    return [];
  }
}

function writeLocalRecentVideos(items: RecentVideoItem[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(items));
  } catch {}
}

export async function saveOnboardingPrefs(uid: string | null, prefs: OnboardingPrefs) {
  saveLocalOnboardingPrefs(prefs);
  if (!uid) return;
  const db = getFirebaseDb();
  if (!db) return;
  try {
    await setDoc(
      doc(db, "users", uid),
      {
        topics: prefs.topics,
        level: prefs.level,
        dailyGoalMinutes: prefs.dailyGoalMinutes ?? 30,
        onboardingCompleted: true,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch {
    // Keep local prefs as fallback when Firestore isn't enabled yet
  }
}

export async function fetchUserOnboardingPrefs(uid: string): Promise<OnboardingPrefs | null> {
  const db = getFirebaseDb();
  if (!db) return readLocalOnboardingPrefs();
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) return readLocalOnboardingPrefs();
    const data = snap.data();
    if (Array.isArray(data.topics) && typeof data.level === "string") {
      return {
        topics: data.topics,
        level: data.level as SkillLevel,
        dailyGoalMinutes:
          typeof data.dailyGoalMinutes === "number" ? data.dailyGoalMinutes : 30,
        completedAt: new Date().toISOString(),
      };
    }
    return readLocalOnboardingPrefs();
  } catch {
    return readLocalOnboardingPrefs();
  }
}

export async function fetchUserFeedState(uid: string | null): Promise<UserFeedState> {
  const localPrefs = readLocalOnboardingPrefs();
  const localSaved = readLocalSavedVideos();
  const localRecent = readLocalRecentVideos();
  if (!uid) {
    return { prefs: localPrefs, savedVideoIds: localSaved, recentVideos: localRecent };
  }
  const db = getFirebaseDb();
  if (!db) {
    return { prefs: localPrefs, savedVideoIds: localSaved, recentVideos: localRecent };
  }
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) {
      return { prefs: localPrefs, savedVideoIds: localSaved, recentVideos: localRecent };
    }
    const data = snap.data();
    const prefs: OnboardingPrefs | null =
      Array.isArray(data.topics) && typeof data.level === "string"
        ? {
            topics: data.topics,
            level: data.level as SkillLevel,
            dailyGoalMinutes:
              typeof data.dailyGoalMinutes === "number" ? data.dailyGoalMinutes : 30,
            completedAt: new Date().toISOString(),
          }
        : localPrefs;
    const savedVideoIds = Array.isArray(data.savedVideoIds)
      ? (data.savedVideoIds as string[])
      : localSaved;
    const recentVideos = Array.isArray(data.recentVideos)
      ? (data.recentVideos as RecentVideoItem[])
      : localRecent;
    if (prefs) saveLocalOnboardingPrefs(prefs);
    writeLocalSavedVideos(savedVideoIds);
    writeLocalRecentVideos(recentVideos);
    return { prefs, savedVideoIds, recentVideos };
  } catch {
    return { prefs: localPrefs, savedVideoIds: localSaved, recentVideos: localRecent };
  }
}

export async function toggleSavedVideo(
  uid: string | null,
  videoId: string,
  current: string[]
): Promise<string[]> {
  const exists = current.includes(videoId);
  const next = exists ? current.filter((id) => id !== videoId) : [videoId, ...current];
  writeLocalSavedVideos(next);
  if (!uid) return next;
  const db = getFirebaseDb();
  if (!db) return next;
  try {
    await setDoc(
      doc(db, "users", uid),
      { savedVideoIds: next, updatedAt: serverTimestamp() },
      { merge: true }
    );
  } catch {}
  return next;
}

export async function recordRecentVideo(
  uid: string | null,
  item: Omit<RecentVideoItem, "watchedAt">
): Promise<RecentVideoItem[]> {
  const existing = readLocalRecentVideos().filter((r) => r.videoId !== item.videoId);
  const next: RecentVideoItem[] = [
    { ...item, watchedAt: new Date().toISOString() },
    ...existing,
  ].slice(0, 6);
  writeLocalRecentVideos(next);
  if (!uid) return next;
  const db = getFirebaseDb();
  if (!db) return next;
  try {
    await setDoc(
      doc(db, "users", uid),
      { recentVideos: next, updatedAt: serverTimestamp() },
      { merge: true }
    );
  } catch {}
  return next;
}
