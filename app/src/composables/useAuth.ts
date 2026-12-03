/*
 * Qui est connectée ? Connexion / inscription / déconnexion avec Firebase Authentication.
 * Personne A (phase 2, tâche A1).
 */
import { shallowRef } from 'vue';
import type { User } from 'firebase/auth';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { auth } from '@/services/firebase';
import { restaurerProfil } from '@/composables/useProfil';
import { useCycles } from '@/composables/useCycles';

const utilisateur = shallowRef<User | null>(null);

export function restaurerSession(): Promise<void> {
  return new Promise((resolve) => {
    onAuthStateChanged(auth, (u) => {
      utilisateur.value = u;   // la personne connectée, ou null
      resolve();               // la 1re fois : main.ts peut continuer (les fois suivantes : sans effet)
    });
  });
}

export function messageErreurAuth(e: unknown): string {
  const code = e instanceof FirebaseError ? e.code : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-mail ou mot de passe incorrect.';
    case 'auth/email-already-in-use':
      return 'Un compte existe déjà avec cet e-mail.';
    case 'auth/weak-password':
      return 'Le mot de passe doit contenir au moins 6 caractères.';
    case 'auth/invalid-email':
      return "L'adresse e-mail n'est pas valide.";
    case 'auth/missing-password':
      return 'Le mot de passe est obligatoire.';
    case 'auth/network-request-failed':
      return 'Pas de connexion internet.';
    case 'auth/too-many-requests':
      return 'Trop de tentatives. Réessaie dans quelques minutes.';
    default:
      return 'La connexion a échoué. Réessaie.';
  }
}

export function useAuth() {
  const { charger, vider } = useCycles();

  /** Ce qu'on fait juste après qu'une personne s'est connectée (ou a créé son compte). */
  async function apresConnexion(u: User): Promise<void> {
    utilisateur.value = u;      // tout de suite, sans attendre onAuthStateChanged
    await restaurerProfil();    // le profil de CETTE personne (fonction de B)
    await charger();            // SES cycles, depuis l'API
  }

  /** Se connecter avec un compte existant. Les erreurs remontent à la page (toast). */
  async function connecter(email: string, motDePasse: string): Promise<void> {
    const resultat = await signInWithEmailAndPassword(auth, email.trim(), motDePasse);
    await apresConnexion(resultat.user);
  }

  /** Créer un compte : Firebase connecte automatiquement la nouvelle utilisatrice. */
  async function inscrire(email: string, motDePasse: string): Promise<void> {
    const resultat = await createUserWithEmailAndPassword(auth, email.trim(), motDePasse);
    await apresConnexion(resultat.user);
  }

  /** Se déconnecter et oublier les données de la personne. */
  async function deconnecter(): Promise<void> {
    await signOut(auth);
    utilisateur.value = null;
    vider();                    // plus de cycles en mémoire
    await restaurerProfil();    // revient au profil par défaut
  }

  return { utilisateur, connecter, inscrire, deconnecter };
}