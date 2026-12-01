<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Mon compte</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <!-- 1. Le formulaire : il modifie les variables LOCALES (pseudo, difficulte), pas joueur -->
      <ion-input
        v-model="pseudo"
        label="Pseudo"
        label-placement="floating"
        fill="outline"
        :maxlength="20"
        :class="{ 'ion-invalid ion-touched': erreurPseudo !== '' }"
        :error-text="erreurPseudo"
      />

      <h3>Difficulté : {{ difficulte }} / 5</h3>
      <ion-range :min="1" :max="5" :step="1" :snaps="true" :value="difficulte"
        aria-label="Difficulté" @ion-input="changerDifficulte" />

      <!-- 2. Le bouton est grisé tant que rien n'a changé -->
      <ion-button expand="block" class="ion-margin-top" :disabled="!aChange" @click="sauvegarder">
        Enregistrer
      </ion-button>

      <!-- 3. Action dangereuse : couleur danger + confirmation -->
      <ion-button expand="block" fill="outline" color="danger" @click="confirmerReinitialisation">
        Effacer ma progression
      </ion-button>

      <!-- 4. Section informative, sans logique -->
      <ion-text color="medium">
        <p class="apropos">Version {{ VERSION }}</p>
      </ion-text>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonInput, IonRange, IonButton, IonText,
  alertController, toastController, useIonRouter,
  type RangeCustomEvent,
} from '@ionic/vue';
import { useJoueur } from '@/composables/useJoueur';

const VERSION = '1.0.0';

const ionRouter = useIonRouter();                 // pour changer de page par le code
const { joueur, enregistrerJoueur, reinitialiser } = useJoueur();  // l'état PARTAGÉ + ses actions

// COPIE locale de l'état partagé : on n'écrit jamais directement dans joueur.value
const pseudo = ref(joueur.value.pseudo);
const difficulte = ref(joueur.value.difficulte);
const erreurPseudo = ref('');                     // '' = pas d'erreur, sinon le texte à afficher

// true si le formulaire est différent de ce qui est enregistré
const aChange = computed<boolean>(
  () => pseudo.value.trim() !== joueur.value.pseudo || difficulte.value !== joueur.value.difficulte,
);

// ion-range peut renvoyer un nombre OU { lower, upper } : on ne garde que le nombre
function changerDifficulte(event: RangeCustomEvent): void {
  const v = event.detail.value;
  if (typeof v === 'number') difficulte.value = v;
}

// Petite fonction réutilisable pour tous les messages
async function afficherToast(message: string, color: string): Promise<void> {
  const toast = await toastController.create({ message, color, duration: 2000, position: 'top' });
  await toast.present();
}

async function sauvegarder(): Promise<void> {
  erreurPseudo.value = '';                        // 1. on efface l'ancienne erreur
  const propre = pseudo.value.trim();             // 2. on enlève les espaces autour
  if (propre === '') {                            // 3. validation
    erreurPseudo.value = 'Le pseudo est obligatoire.';
    return;                                       //    on s'arrête : rien n'est enregistré
  }
  // 4. on construit un NOUVEL objet : l'ancien (...joueur.value) + les champs modifiés
  await enregistrerJoueur({ ...joueur.value, pseudo: propre, difficulte: difficulte.value });
  await afficherToast('Compte enregistré', 'success');   // 5. retour visuel
}

async function confirmerReinitialisation(): Promise<void> {
  // 1. on CRÉE l'alerte avec ses deux boutons
  const alerte = await alertController.create({
    header: 'Tout effacer ?',
    message: 'Ta progression sera supprimée.',
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      { text: 'Effacer', role: 'confirm' },
    ],
  });
  await alerte.present();                         // 2. on l'AFFICHE
  const { role } = await alerte.onDidDismiss();   // 3. on ATTEND le bouton cliqué
  if (role !== 'confirm') return;                 // 4. si Annuler : on sort

  await reinitialiser();                          // 5. on efface
  ionRouter.navigate('/bienvenue', 'root', 'replace');  // 6. on repart de zéro, sans bouton « retour »
}
</script>

<style scoped>
.apropos { text-align: center; font-size: 0.85rem; margin-top: 24px; }
</style>