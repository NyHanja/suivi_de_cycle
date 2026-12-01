<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Bienvenue</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-text color="medium"><p>Étape {{ etape }} sur 3</p></ion-text>

      <!-- Étape 1 : prénom -->
      <div v-if="etape === 1">
        <h2>Comment t'appelles-tu ?</h2>
        <ion-input
          v-model="prenom"
          label="Prénom"
          label-placement="floating"
          fill="outline"
          :maxlength="30"
          @keyup.enter="suivant"
        />
      </div>

      <!-- Étape 2 : durée du cycle -->
      <div v-else-if="etape === 2">
        <h2>Ton cycle dure en général…</h2>
        <p class="valeur">{{ dureeCycle }} jours</p>
        <ion-range
          :min="21"
          :max="35"
          :step="1"
          :pin="true"
          :value="dureeCycle"
          aria-label="Durée du cycle"
          @ion-input="changerCycle"
        />
        <ion-text color="medium">
          <p>C'est le nombre de jours entre le début de tes règles et le début des suivantes. Si tu ne sais pas, garde 28.</p>
        </ion-text>
      </div>

      <!-- Étape 3 : durée des règles -->
      <div v-else>
        <h2>Tes règles durent en général…</h2>
        <p class="valeur">{{ dureeRegles }} jours</p>
        <ion-range
          :min="2"
          :max="8"
          :step="1"
          :pin="true"
          :value="dureeRegles"
          aria-label="Durée des règles"
          @ion-input="changerRegles"
        />
      </div>

      <div class="ion-margin-top">
        <ion-button v-if="etape < 3" expand="block" :disabled="!peutAvancer" @click="suivant">
          Suivant
        </ion-button>
        <ion-button v-else expand="block" :disabled="envoi" @click="commencer">Commencer</ion-button>
        <ion-button v-if="etape > 1" expand="block" fill="clear" @click="etape--">Retour</ion-button>
      </div>

      <ion-text color="medium">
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
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonText, IonInput, IonRange, IonButton,
  useIonRouter,
  type RangeCustomEvent,
} from '@ionic/vue';
import { useProfil } from '@/composables/useProfil';

const ionRouter = useIonRouter();
const { profil, enregistrerProfil } = useProfil();

const etape = ref(1);
const envoi = ref(false);

// Les valeurs de départ viennent du profil (28 / 5 par défaut)
const prenom = ref(profil.value.prenom);
const dureeCycle = ref(profil.value.dureeCycle);
const dureeRegles = ref(profil.value.dureeRegles);

// À l'étape 1, on exige un prénom
const peutAvancer = computed<boolean>(() => etape.value !== 1 || prenom.value.trim() !== '');

/** ion-range peut renvoyer un nombre OU { lower, upper } : on ne garde que le nombre. */
function changerCycle(event: RangeCustomEvent): void {
  const v = event.detail.value;
  if (typeof v === 'number') dureeCycle.value = v;
}

function changerRegles(event: RangeCustomEvent): void {
  const v = event.detail.value;
  if (typeof v === 'number') dureeRegles.value = v;
}

function suivant(): void {
  if (peutAvancer.value && etape.value < 3) etape.value++;
}

async function commencer(): Promise<void> {
  envoi.value = true;
  await enregistrerProfil({
    ...profil.value,
    prenom: prenom.value.trim(),
    dureeCycle: dureeCycle.value,
    dureeRegles: dureeRegles.value,
    configure: true,
  });
  // 'root' + 'replace' : on ne peut pas revenir à Bienvenue avec le bouton retour
  ionRouter.navigate('/tabs/aujourdhui', 'root', 'replace');
  envoi.value = false;
}
</script>

<style scoped>
.valeur {
  font-size: 2rem;
  font-weight: 700;
  text-align: center;
  margin: 8px 0;
}
.avertissement {
  font-size: 0.8rem;
  text-align: center;
  margin-top: 24px;
}
</style>