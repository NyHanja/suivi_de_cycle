/*
 * Qui est connectée ? Connexion / inscription / déconnexion avec Firebase Authentication.
 *
 * ÉTAPE 0 (phase 2) : signatures seulement.
 * PERSONNE A : remplir les TODO (tâche A1).
 * PERSONNE B peut déjà appeler deconnecter() et lire utilisateur dans le Profil.
 */
import { shallowRef } from 'vue';
import type { User } from 'firebase/auth';
// import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
// import { auth } from '@/services/firebase';

// État partagé, déclaré EN DEHORS de la fonction (shallowRef : l'objet User de Firebase est gros,
// Vue n'a pas besoin de surveiller chacun de ses champs).
const utilisateur = shallowRef<User | null>(null);

/** Appelée au démarrage (main.ts) : attend que Firebase dise si une session existe. */
export async function restaurerSession(): Promise<void> {
  // TODO A
}

export function useAuth() {
  /** Se connecter avec un compte existant. */
  async function connecter(email: string, motDePasse: string): Promise<void> {
    // TODO A
    throw new Error(`connecter(${email}, ${motDePasse.length} caractères) : pas encore codé`);
  }

  /** Créer un compte puis être connectée. */
  async function inscrire(email: string, motDePasse: string): Promise<void> {
    // TODO A
    throw new Error(`inscrire(${email}, ${motDePasse.length} caractères) : pas encore codé`);
  }

  /** Se déconnecter. */
  async function deconnecter(): Promise<void> {
    // TODO A
  }

  return { utilisateur, connecter, inscrire, deconnecter };
}
