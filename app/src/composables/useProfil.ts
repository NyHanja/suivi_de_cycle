/*
 * Profil de l'utilisatrice, stocké par uid avec Preferences (via @/services/stockage).
 * Même modèle que useFavoris.ts (fiche 08).
 */
import { ref } from 'vue';
import type { Profil } from '@/types/cycle';
import { lire, ecrire } from '@/services/stockage';
import { uidCourant } from '@/services/firebase';

export const PROFIL_DEFAUT: Profil = {
  prenom: '',
  dureeCycle: 28,
  dureeRegles: 5,
  configure: false,
};

// État déclaré EN DEHORS de la fonction : toutes les pages partagent le même profil.
const profil = ref<Profil>({ ...PROFIL_DEFAUT });

let cleActive: string | null = null;
let lecture: Promise<void> | null = null;

function cleProfil(): string {
  const uid = uidCourant();
  return uid ? `profil-${uid}` : 'profil-invite';
}

/** Garde de type, comme estPanier : la donnée lue est-elle bien un Profil ? */
export function estProfil(x: unknown): x is Profil {
  if (typeof x !== 'object' || x === null) {
    return false;
  }
  const p = x as Record<string, unknown>;
  return (
    typeof p.prenom === 'string' &&
    Number.isInteger(p.dureeCycle) &&
    Number.isInteger(p.dureeRegles) &&
    typeof p.configure === 'boolean'
  );
}

/**
 * Appelée dans main.ts avant d'afficher l'application (et dans la garde du routeur).
 * Si l'uid a changé depuis la dernière lecture, recharge le profil correspondant.
 */
export function restaurerProfil(forcer = false): Promise<void> {
  const cible = cleProfil();

  if (forcer || cleActive !== cible) {
    cleActive = cible;
    profil.value = { ...PROFIL_DEFAUT };
    lecture = lire<Profil>(cible, { ...PROFIL_DEFAUT }, estProfil).then((p) => {
      if (cleActive === cible) {
        profil.value = p;
      }
    });
  }

  return lecture ?? Promise.resolve();
}

export function useProfil() {
  /** Remplace le profil et l'enregistre pour l'utilisatrice courante. */
  async function enregistrerProfil(nouveau: Profil): Promise<void> {
    const cible = cleProfil();
    cleActive = cible;
    profil.value = nouveau;
    await ecrire<Profil>(cible, profil.value);
  }

  /** « Effacer mes données » : retour au profil par défaut (configure = false) pour l'uid courant. */
  async function reinitialiser(): Promise<void> {
    const cible = cleProfil();
    cleActive = cible;
    profil.value = { ...PROFIL_DEFAUT };
    await ecrire<Profil>(cible, profil.value);
  }

  /** Réinitialise l'état local du profil ; à appeler lors d'une déconnexion. */
  async function deconnecterProfil(): Promise<void> {
    cleActive = null;
    lecture = null;
    profil.value = { ...PROFIL_DEFAUT };
  }

  return {
    profil,
    restaurerProfil,
    enregistrerProfil,
    reinitialiser,
    deconnecterProfil,
  };
}