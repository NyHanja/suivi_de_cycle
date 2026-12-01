<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Mes notes</ion-title>
      </ion-toolbar>
      <ion-toolbar>
        <ion-searchbar v-model="recherche" placeholder="Rechercher un titre" :debounce="250" />
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <!-- Tirer vers le bas pour recharger -->
      <ion-refresher slot="fixed" @ion-refresh="rafraichir">
        <ion-refresher-content />
      </ion-refresher>

      <!-- 1. Premier chargement : spinner (mais pas pendant un simple rafraîchissement) -->
      <div v-if="chargement && notes.length === 0" class="ion-text-center ion-padding">
        <ion-spinner />
      </div>

      <!-- 2. Erreur : message + bouton qui relance charger() -->
      <div v-else-if="erreur" class="ion-padding">
        <ion-text color="danger"><p>{{ erreur }}</p></ion-text>
        <ion-button expand="block" @click="charger">Réessayer</ion-button>
      </div>

      <!-- 3. La liste -->
      <ion-list v-else>
        <ion-item
          v-for="n in notesFiltrees"
          :key="n.id"
          :router-link="`/tabs/notes/${n.id}`"
        >
          <ion-label>
            <h2>{{ n.titre }}</h2>
            <p>{{ formatJour(n.date) }} · Urgence {{ libelleUrgence(n.urgence).toLowerCase() }}</p>
            <p>
              <ion-badge v-for="t in n.tags" :key="t.id" color="secondary" class="tag">{{ t.nom }}</ion-badge>
            </p>
          </ion-label>
        </ion-item>

        <!-- 4. Liste vide (soit rien d'enregistré, soit rien ne correspond à la recherche) -->
        <ion-item v-if="notesFiltrees.length === 0" lines="none">
          <ion-label class="ion-text-center" color="medium">Aucune note.</ion-label>
        </ion-item>
      </ion-list>

      <!-- Bouton rond « + » en bas à droite -->
      <ion-fab slot="fixed" vertical="bottom" horizontal="end">
        <ion-fab-button router-link="/tabs/notes/nouveau" aria-label="Nouvelle note">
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
  IonFab, IonFabButton,
  onIonViewWillEnter,
  type RefresherCustomEvent,
} from '@ionic/vue';
import { add } from 'ionicons/icons';
import { useNotes, libelleUrgence } from '@/composables/useNotes';

const { notes, chargement, erreur, charger } = useNotes();
const recherche = ref('');

/** "2026-11-20" -> "20 novembre 2026". `T00:00:00` = minuit LOCAL (sans ça, JS lit la date en UTC et peut décaler). */
function formatJour(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// computed : se recalcule tout seul quand `notes` ou `recherche` change
const notesFiltrees = computed(() => {
  const mot = recherche.value.trim().toLowerCase();
  return notes.value.filter((n) => n.titre.toLowerCase().includes(mot));
});

async function rafraichir(event: RefresherCustomEvent): Promise<void> {
  await charger();
  await event.target.complete(); // sans ça, la roue du refresher tourne pour toujours
}

// Appelée à chaque fois qu'on arrive sur la page (y compris en revenant d'une autre)
onIonViewWillEnter(charger);
</script>

<style scoped>
.tag {
  margin-right: 4px;
}
</style>