<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Journal</ion-title>
      </ion-toolbar>
      <ion-toolbar>
        <ion-searchbar v-model="recherche" placeholder="Rechercher dans les notes" :debounce="250" />
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <!-- Tirer vers le bas pour recharger -->
      <ion-refresher slot="fixed" @ion-refresh="rafraichir">
        <ion-refresher-content />
      </ion-refresher>

      <!-- 1. Premier chargement : spinner (pas pendant un simple rafraîchissement) -->
      <div v-if="chargement && entrees.length === 0" class="ion-text-center ion-padding">
        <ion-spinner />
      </div>

      <!-- 2. Erreur : message + bouton qui relance charger() -->
      <div v-else-if="erreur" class="ion-padding">
        <ion-text color="danger"><p>{{ erreur }}</p></ion-text>
        <ion-button expand="block" @click="charger">Réessayer</ion-button>
      </div>

      <!-- 3. La liste -->
      <ion-list v-else>
        <ion-item v-for="e in entreesFiltrees" :key="e.id" :router-link="`/tabs/journal/${e.id}`">
          <ion-thumbnail v-if="e.photo" slot="start">
            <img :src="api.urlPhoto(e.photo)" :alt="`Photo du ${e.date}`" />
          </ion-thumbnail>
          <ion-label>
            <h2>{{ formatJour(e.date) }}</h2>
            <p v-if="e.flux !== null">Flux : {{ libelleFlux(e.flux) }}</p>
            <p v-if="e.humeur !== null">Humeur : {{ libelleHumeur(e.humeur) }}</p>
            <p v-if="e.symptomes.length > 0">
              <ion-badge v-for="s in e.symptomes" :key="s.id" color="secondary" class="badge">{{ s.nom }}</ion-badge>
            </p>
            <p v-if="e.note !== ''">« {{ e.note }} »</p>
          </ion-label>
        </ion-item>

        <!-- 4. Liste vide (rien d'enregistré, ou rien ne correspond à la recherche) -->
        <ion-item v-if="entreesFiltrees.length === 0" lines="none">
          <ion-label class="ion-text-center" color="medium">Aucune entrée.</ion-label>
        </ion-item>
      </ion-list>

      <!-- Bouton rond « + » en bas à droite -->
      <ion-fab slot="fixed" vertical="bottom" horizontal="end">
        <ion-fab-button router-link="/tabs/journal/nouveau" aria-label="Nouvelle entrée">
          <ion-icon :icon="add" />
        </ion-fab-button>
      </ion-fab>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItem, IonLabel, IonSpinner,
  IonText, IonButton, IonBadge, IonIcon, IonSearchbar, IonRefresher, IonRefresherContent,
  IonFab, IonFabButton, IonThumbnail,
  onIonViewWillEnter,
  type RefresherCustomEvent,
} from '@ionic/vue';
import { add } from 'ionicons/icons';
import api from '@/services/api';
import { useJournal, libelleFlux, libelleHumeur } from '@/composables/useJournal';

const { entrees, chargement, erreur, charger } = useJournal();
const recherche = ref('');

function formatJour(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

const entreesFiltrees = computed(() => {
  const mot = recherche.value.trim().toLowerCase();
  return entrees.value.filter((e) => e.note.toLowerCase().includes(mot));
});

async function rafraichir(event: RefresherCustomEvent): Promise<void> {
  await charger();
  await event.target.complete();
}

onIonViewWillEnter(charger);
</script>

<style scoped>
.badge {
  margin-right: 4px;
}
</style>