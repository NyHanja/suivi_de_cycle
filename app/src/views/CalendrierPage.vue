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
        <ion-text color="danger">
          <p>{{ erreur }}</p>
        </ion-text>
        <ion-button expand="block" @click="charger">Réessayer</ion-button>
      </div>

      <div v-else-if="vue === 'historique'">
        <p class="ion-text-center">
          Durée moyenne de tes cycles : <strong>{{ moyenne }} jours</strong>
        </p>

        <ion-list>
          <ion-item v-for="c in cycles" :key="c.id" :router-link="`/tabs/calendrier/${c.id}`">
            <ion-label>
              <h2>{{ formatJour(c.debut) }}</h2>
              <p>Règles : {{ dureeRegles(c) }}</p>
            </ion-label>
          </ion-item>

          <ion-item v-if="cycles.length === 0" lines="none">
            <ion-label class="ion-text-center" color="medium">Aucun cycle enregistré.</ion-label>
          </ion-item>
        </ion-list>
      </div>

      <div v-else class="ion-padding">
        <div class="navigation-mois">
          <ion-button fill="clear" @click="moisPrecedent">
            <ion-icon slot="icon-only" :icon="chevronBack" />
          </ion-button>

          <h2>{{ titreMois }}</h2>

          <ion-button fill="clear" @click="moisSuivant">
            <ion-icon slot="icon-only" :icon="chevronForward" />
          </ion-button>
        </div>

        <div class="grille">
          <div v-for="(lettre, i) in joursSemaine" :key="i" class="entete">
            {{ lettre }}
          </div>
        </div>

        <div class="grille">
          <div v-for="(d, i) in cases" :key="i" class="case"
            :class="[d ? typeDuJour(d) : null, { aujourdhui: d === aujourdhui() }]">
            <span v-if="d">{{ Number(d.slice(8)) }}</span>
          </div>
        </div>
        <div class="legende">
            <span><i class="pastille regles"></i> Règles</span>
            <span><i class="pastille prevu"></i> Prévues</span>
            <span><i class="pastille fertile"></i> Fertile</span>
          </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonSegment, IonSegmentButton,
  IonLabel, IonList, IonItem, IonSpinner, IonText, IonButton, IonIcon
} from '@ionic/vue';
import { useCycles } from '@/composables/useCycles';
import { useProfil } from '@/composables/useProfil';
import { dureeMoyenne, ecartEnJours, formatJour, aujourdhui, joursDuMois, ajouterJours } from '@/utils/calculs';
import type { Cycle } from '@/types/cycle';
import { chevronBack, chevronForward } from 'ionicons/icons';

const { cycles, chargement, erreur, charger, prediction } = useCycles();
const { profil } = useProfil();

const vue = ref('historique');

const moyenne = computed(() => dureeMoyenne(cycles.value, profil.value.dureeCycle));
const annee = ref(Number(aujourdhui().slice(0, 4)));
const mois = ref(Number(aujourdhui().slice(5, 7)));

const cases = computed(() => joursDuMois(annee.value, mois.value));
const joursSemaine = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

const titreMois = computed(() =>
  new Date(annee.value, mois.value - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
);

function moisPrecedent(): void {
  if (mois.value === 1) {
    mois.value = 12;
    annee.value = annee.value - 1;
  } else {
    mois.value = mois.value - 1;
  }
}

function moisSuivant(): void {
  if (mois.value === 12) {
    mois.value = 1;
    annee.value = annee.value + 1;
  } else {
    mois.value = mois.value + 1;
  }
}

function dureeRegles(c: Cycle): string {
  if (!c.fin) return 'en cours';
  const n = ecartEnJours(c.debut, c.fin) + 1;
  return n === 1 ? '1 jour' : `${n} jours`;
}

/** true si date est entre debut et fin (bornes comprises) */
function entre(date: string, debut: string, fin: string): boolean {
  return date >= debut && date <= fin;
}

function finAffichee(c: Cycle): string {
  if (c.fin !== null) return c.fin;
  return ajouterJours(c.debut, profil.value.dureeRegles - 1);
}

function typeDuJour(date: string): TypeJour | null {
  for (const c of cycles.value) {
    if (entre(date, c.debut, finAffichee(c))) return 'regles';
  }

  const p = prediction.value;
  if (!p) return null;

  if (entre(date, p.prochainesRegles, ajouterJours(p.prochainesRegles, profil.value.dureeRegles-1))) return 'prevu';

  if (entre(date, p.fenetreFertile.debut, p.fenetreFertile.fin)) return 'fertile';

  return null;
}

export type TypeJour = 'regles' | 'prevu' | 'fertile';

onMounted(charger);
</script>
<style scoped>
.navigation-mois {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.navigation-mois h2 {
  margin: 0;
  text-transform: capitalize;
}

.grille {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
}

.entete {
  text-align: center;
  font-weight: bold;
  color: var(--ion-color-medium);
  padding: 8px 0;
}

.case {
  aspect-ratio: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
}

.case.aujourdhui {
  border: 2px solid var(--ion-color-primary);
}

.regles  { background: rgba(220, 53, 69, 0.55); }
.prevu   { background: rgba(244, 143, 177, 0.45); }
.fertile { background: rgba(156, 39, 176, 0.40); }

.legende {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 16px;
  font-size: 14px;
}
.pastille {
  display: inline-block;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  margin-right: 6px;
}
</style>
