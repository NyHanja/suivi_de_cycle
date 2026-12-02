/*
 * Connexion à Firebase (phase 2). Fichier FIGÉ après l'étape 0.
 * Les valeurs viennent de app/.env (voir src/env.d.ts pour leurs types).
 */
import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence } from 'firebase/auth';

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
});

// indexedDBLocalPersistence : la session reste ouverte quand on ferme l'app (marche aussi dans l'APK)
export const auth = initializeAuth(app, { persistence: indexedDBLocalPersistence });

/**
 * L'uid de l'utilisatrice connectée, ou null.
 * Tant que le login n'est pas codé (A), on peut tester avec un faux uid :
 * ligne VITE_UID_TEST=test-a (ou test-b) dans .env. À retirer de .env à la fin du projet.
 */
export function uidCourant(): string | null {
  return auth.currentUser?.uid ?? import.meta.env.VITE_UID_TEST ?? null;
}
