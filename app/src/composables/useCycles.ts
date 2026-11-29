/*
 * Les cycles viennent de l'API ; les prédictions sont calculées à partir
 * des cycles et du profil. Même modèle que usePanier.ts.
 *
 * ÉTAPE 0 : signatures seulement.
 * PERSONNE A : remplir les TODO (tâche A3), avec utils/calculs.ts (tâche A2).
 */
import { ref, computed } from "vue";
import type { Cycle, Prediction } from "@/types/cycle";
import { useProfil } from "@/composables/useProfil";
import api from "@/services/api";
import { predire, aujourdhui } from "@/utils/calculs";

// État partagé, déclaré EN DEHORS de la fonction.
const cycles = ref<Cycle[]>([]);
const chargement = ref(false);
const erreur = ref<string | null>(null);

export function useCycles() {
  const { profil } = useProfil();

  /** GET /cycles -> remplit cycles (spinner + message d'erreur comme MenuPage). */
  async function charger(): Promise<void> {
    chargement.value = true;
    erreur.value = null;

    try {
      cycles.value = await api.getCycles();
    } catch (e) {
      erreur.value = "Impossible de joindre l'API. Est-elle lancée ?";
      console.error(e);
    } finally {
      chargement.value = false;
    }
  }

  /** POST /cycles : les règles commencent à cette date ("AAAA-MM-JJ"). */
  async function commencerRegles(date: string): Promise<void> {
    const cycle = await api.commencerCycle(date);
    cycles.value.unshift(cycle);
  }

  /** PATCH /cycles/:id : les règles se terminent à cette date. */
  async function terminerRegles(id: number, date: string): Promise<void> {
    const modifie = await api.terminerCycle(id, date);
    const cycle = cycles.value.find((c) => c.id === id); // ② trouver notre cycle dans la liste
    if (cycle) {
      cycle.fin = modifie.fin; //    et recopier la nouvelle fin
    }
  }

  /** DELETE /cycles/:id */
  async function supprimer(id: number): Promise<void> {
    await api.supprimerCycle(id);
    cycles.value = cycles.value.filter((c) => c.id !== id); // ② garder tous les cycles SAUF celui-là
  }

  /** Le cycle dont les règles sont en cours (fin === null), ou null. */
  const cycleEnCours = computed<Cycle | null>(() => {
    return cycles.value.find((c) => c.fin === null) ?? null;
  });

  /** Prédiction du jour, ou null s'il n'y a aucun cycle. */
  const prediction = computed<Prediction | null>(() => {
    return predire(cycles.value, profil.value, aujourdhui());
  });

  return {
    cycles,
    chargement,
    erreur,
    charger,
    commencerRegles,
    terminerRegles,
    supprimer,
    cycleEnCours,
    prediction,
  };
}
