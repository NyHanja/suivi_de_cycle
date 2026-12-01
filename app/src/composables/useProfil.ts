/*
 * Profil de l'utilisatrice, stocké sur le téléphone avec Preferences.
 * Même modèle que useFavoris.ts (fiche 08).
 */
import { ref } from 'vue';
import type { Profil } from '@/types/cycle';
import { lire, ecrire } from '@/services/stockage';

const CLE_PROFIL = 'profil';

export const PROFIL_DEFAUT: Profil = {
  prenom: '',
  dureeCycle: 28,
  dureeRegles: 5,
  configure: false,
};

// État déclaré EN DEHORS de la fonction : toutes les pages partagent le même profil.
const profil = ref<Profil>({ ...PROFIL_DEFAUT });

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

// La lecture est faite UNE seule fois : main.ts ET la garde du routeur peuvent
// appeler restaurerProfil(), elles reçoivent la même promesse.
let lecture: Promise<void> | null = null;

/** Appelée dans main.ts avant d'afficher l'application (et dans la garde du routeur). */
export function restaurerProfil(): Promise<void> {
  if (lecture === null) {
    lecture = lire<Profil>(CLE_PROFIL, { ...PROFIL_DEFAUT }, estProfil).then((p) => {
      profil.value = p;
    });
  }
  return lecture;
}

export function useProfil() {
  /** Remplace le profil et l'enregistre sur le téléphone. */
  async function enregistrerProfil(nouveau: Profil): Promise<void> {
    profil.value = nouveau;
    await ecrire<Profil>(CLE_PROFIL, profil.value);
  }

  /** « Effacer mes données » : retour au profil par défaut (configure = false). */
  async function reinitialiser(): Promise<void> {
    profil.value = { ...PROFIL_DEFAUT };
    await ecrire<Profil>(CLE_PROFIL, profil.value);
  }

  return { profil, enregistrerProfil, reinitialiser };
}