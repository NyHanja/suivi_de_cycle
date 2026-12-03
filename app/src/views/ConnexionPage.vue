<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Suivi de cycle</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-segment v-model="mode">
        <ion-segment-button value="connexion">
          <ion-label>Se connecter</ion-label>
        </ion-segment-button>
        <ion-segment-button value="inscription">
          <ion-label>Creer un compte</ion-label>
        </ion-segment-button>
      </ion-segment>

      <form class="formulaire" @submit.prevent="valider">
        <ion-input
          v-model="email"
          type="email"
          label="E-mail"
          label-placement="stacked"
          fill="outline"
          autocomplete="email"
        />
        <ion-input
          v-model="motDePasse"
          type="password"
          label="Mot de passe"
          label-placement="stacked"
          fill="outline"
          :helper-text="aide"
        />

        <ion-button type="submit" expand="block" :disabled="enCours">
          <ion-spinner v-if="enCours" name="crescent" />
          <span v-else>{{ texteBouton }}</span>
        </ion-button>
      </form>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed } from "vue";
import { useRouter } from "vue-router";
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonSegment, IonSegmentButton,
  IonLabel, IonInput, IonButton, IonSpinner, toastController,
} from "@ionic/vue";
import { useAuth, messageErreurAuth } from "@/composables/useAuth";

const router = useRouter();
const { connecter, inscrire } = useAuth();

const mode = ref("connexion");
const email = ref("");
const motDePasse = ref("");
const enCours = ref(false);

const texteBouton = computed(() => (mode.value === "connexion" ? "Se connecter" : "Creer mon compte"));
const aide = computed(() => (mode.value === "inscription" ? "6 caracteres minimum" : undefined));

async function afficherToast(message: string, couleur: string): Promise<void> {
  const toast = await toastController.create({ message, color: couleur, duration: 2500, position: "top" });
  await toast.present();
}

async function valider(): Promise<void> {
  if (!email.value || !motDePasse.value) {
    await afficherToast("Remplis les deux champs.", "warning");
    return;
  }

  enCours.value = true;
  try {
    if (mode.value === "connexion") {
      await connecter(email.value, motDePasse.value);
    } else {
      await inscrire(email.value, motDePasse.value);
    }
    motDePasse.value = "";
    await router.replace("/tabs/aujourdhui");
  } catch (e) {
    await afficherToast(messageErreurAuth(e), "danger");
  } finally {
    enCours.value = false;
  }
}
</script>

<style scoped>
.formulaire {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 24px;
}
</style>