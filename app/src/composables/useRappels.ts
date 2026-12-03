import { ref } from "vue";
import { LocalNotifications } from "@capacitor/local-notifications";
import type { Prediction } from "@/types/cycle";
import { lire, ecrire } from "@/services/stockage";
import { ajouterJours } from "@/utils/calculs";

const ID_RAPPEL = 1;
const ID_TEST = 2;

const actif = ref(false);

function estBooleen(x: unknown): x is boolean {
  return typeof x === "boolean";
}

async function permissionAccordee(): Promise<boolean> {
  const statut = await LocalNotifications.requestPermissions();
  return statut.display === "granted";
}

export function useRappels() {
  async function restaurerRappel(): Promise<void> {
    actif.value = await lire("rappel", false, estBooleen);
  }

  async function programmerRappel(prediction: Prediction | null): Promise<void> {
    try {
      await LocalNotifications.cancel({ notifications: [{ id: ID_RAPPEL }] });
      if (!actif.value || !prediction) return;

      const jour = ajouterJours(prediction.prochainesRegles, -2);
      const quand = new Date(jour + "T09:00:00");
      if (quand <= new Date()) return;

      await LocalNotifications.schedule({
        notifications: [
          {
            id: ID_RAPPEL,
            title: "Suivi de cycle",
            body: "Tes regles sont prevues dans 2 jours.",
            schedule: { at: quand, allowWhileIdle: true },
          },
        ],
      });
    } catch (e) {
      console.error("Rappel non programme", e);
    }
  }

  async function changerRappel(valeur: boolean, prediction: Prediction | null): Promise<boolean> {
    if (valeur && !(await permissionAccordee())) {
      actif.value = false;
      await ecrire("rappel", false);
      return false;
    }
    actif.value = valeur;
    await ecrire("rappel", valeur);
    await programmerRappel(prediction);
    return true;
  }

  async function testerRappel(): Promise<boolean> {
    if (!(await permissionAccordee())) return false;
    await LocalNotifications.schedule({
      notifications: [
        {
          id: ID_TEST,
          title: "Suivi de cycle (test)",
          body: "Les rappels fonctionnent.",
          schedule: { at: new Date(Date.now() + 10_000), allowWhileIdle: true },
        },
      ],
    });
    return true;
  }

  return { actif, restaurerRappel, programmerRappel, changerRappel, testerRappel };
}