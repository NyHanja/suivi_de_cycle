<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/calendrier" />
        </ion-buttons>
        <ion-title>Détail du cycle</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <!-- en train de charger -->
      <div v-if="chargement" class="ion-text-center"><ion-spinner /></div>

      <!-- cycle introuvable (ex : /tabs/calendrier/99) -->
      <ion-text v-else-if="!cycle" color="danger">
        <p>Ce cycle n'existe pas.</p>
      </ion-text>

      <!-- le cycle -->
      <ion-list v-else>
        <ion-item>
          <ion-label>
            <p>Début des règles</p>
            <h2>{{ formatJour(cycle.debut) }}</h2>
          </ion-label>
        </ion-item>
        <ion-item>
          <ion-label>
            <p>Fin des règles</p>
            <h2>{{ cycle.fin ? formatJour(cycle.fin) : 'En cours' }}</h2>
          </ion-label>
        </ion-item>
        <ion-item>
          <ion-label>
            <p>Durée des règles</p>
            <h2>{{ texteRegles }}</h2>
          </ion-label>
        </ion-item>
        <ion-item>
          <ion-label>
            <p>Durée du cycle</p>
            <h2>{{ texteCycle }}</h2>
          </ion-label>
        </ion-item>
      </ion-list>
      <div v-if="cycle" class="ion-margin-top">
        <ion-button v-if="cycle.fin === null" expand="block" @click="terminer">
          Terminer aujourd'hui
        </ion-button>
        <ion-button expand="block" color="danger" fill="outline" @click="supprimerCycle">
          Supprimer ce cycle
        </ion-button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton,
  IonList, IonItem, IonLabel, IonSpinner, IonText, IonButton, toastController, useIonRouter
} from '@ionic/vue';
import { useCycles } from '@/composables/useCycles';
import { formatJour, ecartEnJours, aujourdhui } from '@/utils/calculs';
import { ErreurApi } from '@/services/api';

const route = useRoute();
const ionRouter = useIonRouter();
const { cycles, chargement, charger, terminerRegles, supprimer } = useCycles();

const id = Number(route.params.id);

const cycle = computed(() => cycles.value.find((c) => c.id === id) ?? null);

const texteRegles = computed(() => {
  if (!cycle.value) return '';
  if (!cycle.value.fin) return 'en cours';
  const n = ecartEnJours(cycle.value.debut, cycle.value.fin) + 1;
  return n === 1 ? '1 jour' : `${n} jours`;
});

const texteCycle = computed(() => {
  if (!cycle.value) return '';
  const debut = cycle.value.debut;

  const debutSuivant = cycles.value
    .map((c) => c.debut)
    .filter((d) => d > debut)
    .sort()[0];

  if (debutSuivant) {
    return `${ecartEnJours(debut, debutSuivant)} jours`;
  }
  return `en cours, jour ${ecartEnJours(debut, aujourdhui()) + 1}`;
});

async function terminer(): Promise<void> {
  try {
    await terminerRegles(id, aujourdhui());
    await afficherToast('Règles terminées', 'secondary');
  } catch (e) {
    await afficherErreur(e);
  }
}

async function afficherToast(message: string, color: string): Promise<void> {
  const toast = await toastController.create({ message, color, duration: 2000, position: 'top' });
  await toast.present();
}

async function afficherErreur(e: unknown): Promise<void> {
  if (e instanceof ErreurApi) {
    await afficherToast(e.details.debut ?? e.details.fin ?? e.message, 'danger');
  } else {
    await afficherToast("Impossible de joindre l'API", 'danger');
  }
}

async function supprimerCycle(): Promise<void> {
  try {
    await supprimer(id);
    await afficherToast('Cycle supprimé', 'secondary');
    ionRouter.back();
  } catch (e) {
    await afficherErreur(e);
  }
}

onMounted(() => {
  if (cycles.value.length === 0) charger();
});
</script>
