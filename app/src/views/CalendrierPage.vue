<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Calendrier</ion-title>
      </ion-toolbar>
      <ion-toolbar>
        <ion-segment v-model="vue">
          <ion-segment-button value="mois"><ion-label>Mois</ion-label></ion-segment-button>
          <ion-segment-button value="historique"><ion-label>Historique</ion-label></ion-segment-button>
        </ion-segment>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div v-if="chargement" class="ion-text-center ion-padding"><ion-spinner /></div>

      <div v-else-if="erreur" class="ion-padding">
        <ion-text color="danger"><p>{{ erreur }}</p></ion-text>
        <ion-button expand="block" @click="charger">Réessayer</ion-button>
      </div>

      <div v-else-if="vue === 'historique' ">
        <p class="ion-text-center">
          Durée moyenne de tes cycles : <strong>{{ moyenne }} jours</strong>
        </p>

        <ion-list>
          <ion-item v-for="c in cycles " :key="c.id" :router-link="`/tabs/calendrier/${ c.id }`">
            <ion-label>
              <h2>{{ formatJour( c.debut ) }}</h2>
              <p>Règles : {{ dureeRegles( c ) }}</p>
            </ion-label>
          </ion-item>

          <ion-item v-if="cycles.length === 0" lines="none">
            <ion-label class="ion-text-center" color="medium">Aucun cycle enregistré.</ion-label>
          </ion-item>
        </ion-list>
      </div>

      <!-- Vue Mois : partie 2 -->
      <div v-else class="ion-padding">
        <p>Vue Mois : à faire.</p>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonSegment, IonSegmentButton,
  IonLabel, IonList, IonItem, IonSpinner, IonText, IonButton,
} from '@ionic/vue';
import { useCycles } from '@/composables/useCycles';
import { useProfil } from '@/composables/useProfil';
import { dureeMoyenne, ecartEnJours, formatJour } from '@/utils/calculs';
import type { Cycle } from '@/types/cycle';

const { cycles, chargement, erreur, charger } = useCycles();
const { profil } = useProfil();

const vue = ref('historique');

const moyenne = computed(() => dureeMoyenne(cycles.value , profil.value.dureeCycle ));

function dureeRegles(c: Cycle): string {
  if ( !c.fin ) return 'en cours';
  const n = ecartEnJours(c.debut, c.fin)+1 ;
  return n === 1 ? '1 jour' : `${n} jours`;
}

/** true si date est entre debut et fin (bornes comprises) */
function entre(date: string, debut: string, fin: string): boolean {
  return date >= debut && date <= fin;
}

export type TypeJour = 'regles' | 'prevu' | 'fertile';

onMounted(charger);
</script>
