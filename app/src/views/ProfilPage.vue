<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Profil</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <!-- Prénom -->
      <ion-input
        v-model="prenom"
        label="Prénom"
        label-placement="floating"
        fill="outline"
        :maxlength="30"
        :class="{ 'ion-invalid ion-touched': erreurPrenom !== '' }"
        :error-text="erreurPrenom"
      />

      <!-- Durée du cycle -->
      <h3>Durée du cycle : {{ dureeCycle }} jours</h3>
      <ion-range
        :min="21"
        :max="35"
        :step="1"
        :pin="true"
        :value="dureeCycle"
        aria-label="Durée du cycle"
        @ion-input="changerCycle"
      />

      <!-- Durée des règles -->
      <h3>Durée des règles : {{ dureeRegles }} jours</h3>
      <ion-range
        :min="2"
        :max="8"
        :step="1"
        :pin="true"
        :value="dureeRegles"
        aria-label="Durée des règles"
        @ion-input="changerRegles"
      />

      <!-- Boutons -->
      <ion-button expand="block" class="ion-margin-top" :disabled="!aChange" @click="sauvegarder">
        Enregistrer
      </ion-button>
      <ion-button expand="block" fill="outline" color="danger" @click="confirmerReinitialisation">
        Effacer mes données
      </ion-button>
      <ion-button
        expand="block"
        fill="outline"
        color="medium"
        class="ion-margin-top"
        :disabled="deconnexionEnCours"
        @click="seDeconnecter"
      >
        Se déconnecter
      </ion-button>

      <!-- À propos -->
      <h3 class="ion-margin-top">À propos</h3>
      <ion-text color="medium">
        <!-- <p>Version {{ VERSION }}</p> -->
        <!-- <p>Réalisé par {{ AUTEURS }}</p> -->
        <p class="avertissement">
          Cycle donne des estimations. Ce n'est ni un moyen de contraception, ni un avis médical.
        </p>
      </ion-text>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonInput, IonRange, IonButton, IonText,
  alertController, toastController, useIonRouter, onIonViewWillEnter,
  type RangeCustomEvent,
} from '@ionic/vue';
import { useProfil } from '@/composables/useProfil';

const VERSION = '1.0.0';
const AUTEURS = 'Njary et Ny Hanja';

const ionRouter = useIonRouter();
const { profil, restaurerProfil, enregistrerProfil, reinitialiser, deconnecterProfil } = useProfil();

// COPIE locale de l'état partagé : on n'écrit jamais directement dans profil.value
const prenom = ref(profil.value.prenom);
const dureeCycle = ref(profil.value.dureeCycle);
const dureeRegles = ref(profil.value.dureeRegles);
const erreurPrenom = ref('');
const deconnexionEnCours = ref(false);

// true si le formulaire est différent de ce qui est enregistré
const aChange = computed<boolean>(
  () =>
    prenom.value.trim() !== profil.value.prenom ||
    dureeCycle.value !== profil.value.dureeCycle ||
    dureeRegles.value !== profil.value.dureeRegles,
);

/** Recopie le profil enregistré dans le formulaire (utile quand on revient sur l'onglet). */
function remplirFormulaire(): void {
  prenom.value = profil.value.prenom;
  dureeCycle.value = profil.value.dureeCycle;
  dureeRegles.value = profil.value.dureeRegles;
  erreurPrenom.value = '';
}

async function entrerSurProfil(): Promise<void> {
  await restaurerProfil();
  remplirFormulaire();
}

function changerCycle(event: RangeCustomEvent): void {
  const valeur = event.detail.value;
  if (typeof valeur === 'number') dureeCycle.value = valeur;
}

function changerRegles(event: RangeCustomEvent): void {
  const valeur = event.detail.value;
  if (typeof valeur === 'number') dureeRegles.value = valeur;
}

async function afficherToast(message: string, color: string): Promise<void> {
  const toast = await toastController.create({ message, color, duration: 2000, position: 'top' });
  await toast.present();
}

async function sauvegarder(): Promise<void> {
  erreurPrenom.value = '';
  const propre = prenom.value.trim();
  if (propre === '') {
    erreurPrenom.value = 'Le prénom est requis.';
    return;
  }
  // .value partout : on envoie les VALEURS, pas les ref. configure reste tel quel (true).
  await enregistrerProfil({
    ...profil.value,
    prenom: propre,
    dureeCycle: dureeCycle.value,
    dureeRegles: dureeRegles.value,
  });
  prenom.value = propre; // le champ affiche le prénom nettoyé
  await afficherToast('Profil enregistré', 'success');
}

async function confirmerReinitialisation(): Promise<void> {
  const alerte = await alertController.create({
    header: 'Tout effacer ?',
    message: 'Ton profil sera supprimé de ce téléphone.',
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      { text: 'Effacer', role: 'confirm' },
    ],
  });
  await alerte.present();
  const { role } = await alerte.onDidDismiss();
  if (role !== 'confirm') return;

  await reinitialiser();
  remplirFormulaire();
  ionRouter.navigate('/bienvenue', 'root', 'replace');
}

async function seDeconnecter(): Promise<void> {
  deconnexionEnCours.value = true;
  try {
    // Une fois useAuth() de la personne A fusionné, appelle deconnecter() de useAuth avant deconnecterProfil().
    await deconnecterProfil();
    await afficherToast('Déconnectée', 'medium');
    ionRouter.navigate('/connexion', 'root', 'replace');
  } finally {
    deconnexionEnCours.value = false;
  }
}

onIonViewWillEnter(entrerSurProfil);
</script>

<style scoped>
h3 {
  margin: 20px 0 6px;
  font-size: 1rem;
}
.avertissement {
  font-size: 0.8rem;
}
</style>