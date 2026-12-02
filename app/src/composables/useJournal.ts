/*
 * Journal des symptômes, qui vient de l'API.
 */
import { ref } from 'vue';
import type { EntreeJournal, Flux, Humeur, NouvelleEntree, Symptome } from '@/types/cycle';
import api from '@/services/api';

const entrees = ref<EntreeJournal[]>([]);
const symptomes = ref<Symptome[]>([]);
const chargement = ref(false);
const erreur = ref<string | null>(null);

function trier(liste: EntreeJournal[]): EntreeJournal[] {
  return [...liste].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
}

export function libelleFlux(flux: Flux): string {
  switch (flux) {
    case 'leger':
      return 'Léger';
    case 'moyen':
      return 'Moyen';
    case 'abondant':
      return 'Abondant';
  }
}

export function libelleHumeur(humeur: Humeur): string {
  switch (humeur) {
    case 'bien':
      return 'Bien';
    case 'fatiguee':
      return 'Fatiguée';
    case 'triste':
      return 'Triste';
    case 'irritable':
      return 'Irritable';
    case 'anxieuse':
      return 'Anxieuse';
  }
}

/** Convertit un webPath (ex. Camera.getPhoto / takePhoto) en chaîne data:...;base64,... */
export async function versBase64(webPath: string): Promise<string> {
  const res = await fetch(webPath);
  const blob = await res.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Erreur lors de la conversion en base64'));
      }
    };
    reader.onerror = () => {
      reject(new Error('Erreur lors de la conversion en base64'));
    };
    reader.readAsDataURL(blob);
  });
}

export function useJournal() {
  async function charger(): Promise<void> {
    chargement.value = true;
    erreur.value = null;
    try {
      entrees.value = trier(await api.getJournal());
    } catch {
      erreur.value = "Impossible de joindre l'API. Est-elle lancée ?";
    } finally {
      chargement.value = false;
    }
  }

  async function chargerSymptomes(): Promise<void> {
    if (symptomes.value.length > 0) return;
    symptomes.value = await api.getSymptomes();
  }

  async function ajouter(entree: NouvelleEntree): Promise<EntreeJournal> {
    const creee = await api.creerEntree(entree);
    entrees.value = trier([...entrees.value, creee]);
    return creee;
  }

  async function supprimer(id: number): Promise<void> {
    await api.supprimerEntree(id);
    entrees.value = entrees.value.filter((e) => e.id !== id);
  }

  return { entrees, symptomes, chargement, erreur, charger, chargerSymptomes, ajouter, supprimer };
}