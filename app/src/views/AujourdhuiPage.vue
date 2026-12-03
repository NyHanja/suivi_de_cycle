<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Aujourd'hui</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-refresher slot="fixed" @ion-refresh="rafraichir">
        <ion-refresher-content />
      </ion-refresher>
      <div v-if="chargement" class="ion-text-center">
        <ion-spinner />
      </div>

      <!-- 2. ça a raté -->
      <div v-else-if="erreur">
        <ion-text color="danger">
          <p>{{ erreur }}</p>
        </ion-text>
        <ion-button expand="block" @click="charger">Réessayer</ion-button>
      </div>

      <div v-else-if="prediction">
        <div class="cercle">
          <p class="petit">Jour</p>
          <p class="grand">{{ prediction.jourDuCycle }}</p>
          <p class="petit">{{ libellePhase(prediction.phase) }}</p>
        </div>

        <h2 class="ion-text-center">{{ texteRegles }}</h2>
        <p class="ion-text-center">
          Prochaines règles : {{ formatJour(prediction.prochainesRegles) }}
        </p>
        <p class="ion-text-center">
          Fenêtre fertile : du {{ formatJour(prediction.fenetreFertile.debut) }} au {{
            formatJour(prediction.fenetreFertile.fin) }}
        </p>
        <ion-button expand="block" class="ion-margin-top" @click="basculerRegles">
          {{ cycleEnCours ? 'Mes règles sont terminées' : 'Mes règles ont commencé' }}
        </ion-button>
        <ion-button expand="block" fill="outline" router-link="/tabs/journal/nouveau">
          Noter mes symptômes
        </ion-button>
        <ion-item lines="none" class="ion-margin-top">
          <ion-toggle :checked="actif" @ion-change="surChangementRappel($event.detail.checked)">
            Me prevenir 2 jours avant mes regles
          </ion-toggle>
        </ion-item>
      </div>

      <div v-else class="ion-text-center">
        <h2>Bienvenue !</h2>
        <p>Quand ont commencé tes dernières règles ?</p>

        <input type="date" v-model="dateDebut" :max="aujourdhui()" fill="outline" />
        <ion-button expand="block" class="ion-margin-top" @click="enregistrerPremierCycle()">
          Enregistrer
        </ion-button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import type { RefresherCustomEvent } from '@ionic/core';
import { onMounted, computed, ref, watch } from 'vue';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent,
  IonSpinner, IonText, IonButton, toastController, IonRefresher, IonRefresherContent
} from '@ionic/vue';
import { useCycles } from '@/composables/useCycles';
import { libellePhase, formatJour, aujourdhui } from '@/utils/calculs';
import { ErreurApi } from '@/services/api';
import { useRappels } from "@/composables/useRappels";

const { charger, chargement, erreur, prediction, cycleEnCours,
  commencerRegles, terminerRegles
} = useCycles();
const { actif, restaurerRappel, programmerRappel, changerRappel, testerRappel } = useRappels();
const dateDebut = ref<string>(aujourdhui());

const texteRegles = computed(() => {
  if (!prediction.value) return '';
  const n = prediction.value.joursAvantRegles;

  if (n > 1) return `Règles dans ${n} jours`;
  if (n === 1) return 'Règles demain';
  if (n === 0) return "Règles prévues aujourd'hui";
  return `Retard de ${Math.abs(n)} jours`;
});

async function afficherToast(message: string, couleur: string): Promise<void> {
  const toast = await toastController.create({
    message: message,
    duration: 2000,
    position: 'top',
    color: couleur,
  });
  await toast.present();
}

async function surChangementRappel(valeur: boolean): Promise<void> {
  const ok = await changerRappel(valeur, prediction.value);
  if (!ok) await afficherToast("Autorise les notifications dans les reglages du telephone.", "warning");
  else if (valeur) await afficherToast("Rappel active.", "secondary");
}


async function basculerRegles(): Promise<void> {
  try {
    if (cycleEnCours.value) {
      await terminerRegles(cycleEnCours.value.id, aujourdhui());
      await afficherToast('Règles terminées', 'secondary');
    } else {
      await commencerRegles(aujourdhui());
      await afficherToast('Règles enregistrées', 'secondary');
    }
  } catch (e) {
    afficherErreur(e);
  }
}

async function afficherErreur(e: unknown): Promise<void> {
  if (e instanceof ErreurApi) {
    await afficherToast(e.details.debut ?? e.details.fin ?? e.message, 'danger');
  } else {
    await afficherToast("Impossible de joindre l'API", 'danger');
  }
}

async function enregistrerPremierCycle(): Promise<void> {
  try {
    await commencerRegles(dateDebut.value);
    await afficherToast('Cycle enregistré', 'secondary');
  } catch (e) {
    afficherErreur(e);
  }
}

async function rafraichir(event: RefresherCustomEvent): Promise<void> {
  await charger();
  event.target.complete();   // arrête l'animation qui tourne
}

watch(prediction, (p) => programmerRappel(p));

onMounted(async () => {
  await charger();
  await restaurerRappel();
  await programmerRappel(prediction.value);
});
</script>
<style scoped>
.cercle {
  width: 200px;
  height: 200px;
  margin: 24px auto;
  border-radius: 50%;
  /* carré → rond */
  border: 8px solid var(--ion-color-primary);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}

.cercle p {
  margin: 0;
}

.grand {
  font-size: 64px;
  font-weight: bold;
}

.petit {
  font-size: 16px;
  color: var(--ion-color-medium);
}

.champ-date {
  width: 100%;
  padding: 12px;
  font-size: 18px;
  border: 1px solid var(--ion-color-medium);
  border-radius: 8px;
  background: transparent;
  color: inherit;
  /* même couleur de texte que la page (marche en mode sombre) */
}
</style>
