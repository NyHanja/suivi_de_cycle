<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/journal" />
        </ion-buttons>
        <ion-title>{{ existante || id !== null ? 'Entrée' : 'Nouvelle entrée' }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <!-- A. Spinner -->
      <div v-if="chargement" class="ion-text-center ion-padding">
        <ion-spinner />
      </div>

      <!-- B. Erreur -->
      <div v-else-if="erreurChargement">
        <ion-text color="danger">
          <p>{{ erreurChargement }}</p>
        </ion-text>
        <ion-button expand="block" @click="preparer">Réessayer</ion-button>
      </div>

      <!-- C. Mode lecture -->
      <div v-else-if="existante">
        <ion-list>
          <ion-item>
            <ion-label>
              <h3>Date</h3>
              <p>{{ formatJour(existante.date) }}</p>
            </ion-label>
          </ion-item>

          <ion-item v-if="existante.flux !== null">
            <ion-label>
              <h3>Flux</h3>
              <p>{{ libelleFlux(existante.flux) }}</p>
            </ion-label>
          </ion-item>

          <ion-item v-if="existante.humeur !== null">
            <ion-label>
              <h3>Humeur</h3>
              <p>{{ libelleHumeur(existante.humeur) }}</p>
            </ion-label>
          </ion-item>

          <ion-item v-if="existante.symptomes.length > 0">
            <ion-label>
              <h3>Symptômes</h3>
              <div class="ion-margin-top">
                <ion-badge
                  v-for="s in existante.symptomes"
                  :key="s.id"
                  class="ion-margin-end"
                >
                  {{ s.nom }}
                </ion-badge>
              </div>
            </ion-label>
          </ion-item>

          <ion-item v-if="existante.note && existante.note.trim().length > 0">
            <ion-label>
              <h3>Note</h3>
              <p>{{ existante.note }}</p>
            </ion-label>
          </ion-item>

          <ion-item v-if="existante.photo">
            <ion-label>
              <h3>Photo</h3>
              <img
                :src="api.urlPhoto(existante.photo)"
                :alt="`Photo de l'entrée du ${existante.date}`"
                class="ion-margin-top"
                style="max-width: 100%; border-radius: 8px;"
              />
            </ion-label>
          </ion-item>
        </ion-list>

        <ion-button
          expand="block"
          color="danger"
          fill="outline"
          class="ion-margin-top"
          :disabled="envoi"
          @click="confirmerSuppression"
        >
          Supprimer
        </ion-button>
      </div>

      <!-- D. Mode formulaire -->
      <div v-else>
        <!-- 1. Date -->
        <ion-item>
          <ion-input
            type="date"
            label="Date"
            label-placement="stacked"
            v-model="date"
            :max="aujourdhui()"
          />
        </ion-item>
        <ion-text v-if="erreurs.date" color="danger">
          <p class="ion-padding-start">{{ erreurs.date }}</p>
        </ion-text>

        <!-- 2. Flux -->
        <h3>Flux</h3>
        <ion-segment v-model="flux">
          <ion-segment-button value="aucun">
            <ion-label>Aucun</ion-label>
          </ion-segment-button>
          <ion-segment-button v-for="f in FLUX" :key="f" :value="f">
            <ion-label>{{ libelleFlux(f) }}</ion-label>
          </ion-segment-button>
        </ion-segment>
        <ion-text v-if="erreurs.flux" color="danger">
          <p class="ion-padding-start">{{ erreurs.flux }}</p>
        </ion-text>

        <!-- 3. Humeur -->
        <h3>Humeur</h3>
        <ion-segment scrollable v-model="humeur">
          <ion-segment-button value="aucune">
            <ion-label>Aucune</ion-label>
          </ion-segment-button>
          <ion-segment-button v-for="h in HUMEURS" :key="h" :value="h">
            <ion-label>{{ libelleHumeur(h) }}</ion-label>
          </ion-segment-button>
        </ion-segment>
        <ion-text v-if="erreurs.humeur" color="danger">
          <p class="ion-padding-start">{{ erreurs.humeur }}</p>
        </ion-text>

        <!-- 4. Symptômes -->
        <h3>Symptômes</h3>
        <ion-list>
          <ion-item v-for="s in symptomes" :key="s.id">
            <ion-checkbox
              :checked="symptomeIds.includes(s.id)"
              @ion-change="changerSymptome(s.id, $event)"
            >
              {{ s.nom }}
            </ion-checkbox>
          </ion-item>
        </ion-list>
        <ion-text v-if="erreurs.symptome_ids" color="danger">
          <p class="ion-padding-start">{{ erreurs.symptome_ids }}</p>
        </ion-text>

        <!-- 5. Note -->
        <ion-item class="ion-margin-top">
          <ion-textarea
            v-model="note"
            label="Note"
            label-placement="stacked"
            :maxlength="300"
            :counter="true"
            placeholder="Comment te sens-tu aujourd'hui ?"
          />
        </ion-item>
        <ion-text v-if="erreurs.note" color="danger">
          <p class="ion-padding-start">{{ erreurs.note }}</p>
        </ion-text>

        <!-- Photo (bonus fiche 08 + B3) -->
        <div class="ion-margin-top">
          <ion-button expand="block" fill="outline" @click="choisirPhoto">
            Ajouter une photo
          </ion-button>

          <div v-if="photoApercu" class="ion-margin-top">
            <img
              :src="photoApercu"
              alt="Aperçu de la photo"
              style="max-width: 100%; max-height: 240px; border-radius: 8px;"
            />
            <ion-button
              size="small"
              fill="clear"
              color="medium"
              @click="photoApercu = null"
            >
              Retirer la photo
            </ion-button>
          </div>
        </div>
        <ion-text v-if="erreurs.photo" color="danger">
          <p class="ion-padding-start">{{ erreurs.photo }}</p>
        </ion-text>

        <!-- 6. Enregistrer -->
        <ion-button
          expand="block"
          class="ion-margin-top"
          :disabled="envoi"
          @click="enregistrer"
        >
          Enregistrer
        </ion-button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonBackButton,
  IonList,
  IonItem,
  IonLabel,
  IonInput,
  IonTextarea,
  IonSegment,
  IonSegmentButton,
  IonCheckbox,
  IonButton,
  IonSpinner,
  IonText,
  IonBadge,
  alertController,
  toastController,
  useIonRouter,
  type CheckboxCustomEvent,
} from '@ionic/vue';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import type { EntreeJournal, Flux, Humeur } from '@/types/cycle';
import api, { ErreurApi } from '@/services/api';
import { useJournal, libelleFlux, libelleHumeur, versBase64 } from '@/composables/useJournal';

const route = useRoute();
const ionRouter = useIonRouter();
const { symptomes, chargerSymptomes, ajouter, supprimer } = useJournal();

const id: number | null = typeof route.params.id === 'string' ? Number(route.params.id) : null;

// État de la page
const chargement = ref(true);
const erreurChargement = ref<string | null>(null);
const existante = ref<EntreeJournal | null>(null);

const FLUX: Flux[] = ['leger', 'moyen', 'abondant'];
const HUMEURS: Humeur[] = ['bien', 'fatiguee', 'triste', 'irritable', 'anxieuse'];
type ChoixFlux = Flux | 'aucun';
type ChoixHumeur = Humeur | 'aucune';

// État du formulaire
const date = ref(aujourdhui());
const flux = ref<ChoixFlux>('aucun');
const humeur = ref<ChoixHumeur>('aucune');
const symptomeIds = ref<number[]>([]);
const note = ref('');
const photoApercu = ref<string | null>(null);
const erreurs = ref<Record<string, string>>({});
const envoi = ref(false);

async function choisirPhoto(): Promise<void> {
  try {
    const result = await Camera.getPhoto({
      source: CameraSource.Prompt,
      resultType: CameraResultType.Uri,
    });
    if (result.webPath) {
      photoApercu.value = result.webPath;
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (!msg.toLowerCase().includes('cancel')) {
      await afficherToast("Impossible d'ouvrir la caméra ou la galerie.", 'warning');
    }
  }
}

function aujourdhui(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatJour(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

async function afficherToast(message: string, color: string): Promise<void> {
  const toast = await toastController.create({
    message,
    color,
    duration: 2500,
    position: 'top',
  });
  await toast.present();
}

async function preparer(): Promise<void> {
  chargement.value = true;
  erreurChargement.value = null;
  try {
    if (id === null) {
      await chargerSymptomes();
    } else {
      existante.value = await api.getEntree(id);
    }
  } catch (e) {
    erreurChargement.value =
      e instanceof ErreurApi && e.statut === 404
        ? 'Entrée introuvable.'
        : "Impossible de joindre l'API. Est-elle lancée ?";
  } finally {
    chargement.value = false;
  }
}

function changerSymptome(symptomeId: number, event: CheckboxCustomEvent): void {
  if (event.detail.checked) {
    if (!symptomeIds.value.includes(symptomeId)) {
      symptomeIds.value = [...symptomeIds.value, symptomeId];
    }
  } else {
    symptomeIds.value = symptomeIds.value.filter((x) => x !== symptomeId);
  }
}

async function enregistrer(): Promise<void> {
  erreurs.value = {};
  envoi.value = true;
  try {
    let nomPhoto: string | null = null;
    if (photoApercu.value) {
      const base64 = await versBase64(photoApercu.value);
      const uploaded = await api.envoyerPhoto(base64);
      nomPhoto = uploaded.nom;
    }

    await ajouter({
      date: date.value,
      flux: flux.value === 'aucun' ? null : flux.value,
      humeur: humeur.value === 'aucune' ? null : humeur.value,
      symptome_ids: symptomeIds.value,
      note: note.value.trim(),
      photo: nomPhoto,
    });
    await afficherToast('Entrée enregistrée', 'success');
    ionRouter.navigate('/tabs/journal', 'back', 'replace');
  } catch (e) {
    if (e instanceof ErreurApi) {
      if (e.statut === 422) erreurs.value = e.details;
      await afficherToast(e.message, 'danger');
    } else {
      await afficherToast("Erreur lors de l'enregistrement.", 'danger');
    }
  } finally {
    envoi.value = false;
  }
}

async function confirmerSuppression(): Promise<void> {
  if (id === null) return;
  const alerte = await alertController.create({
    header: 'Supprimer cette entrée ?',
    message: 'Cette action est irréversible.',
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      {
        text: 'Supprimer',
        role: 'destructive',
        handler: async () => {
          envoi.value = true;
          try {
            await supprimer(id);
            await afficherToast('Entrée supprimée', 'success');
            ionRouter.navigate('/tabs/journal', 'back', 'replace');
          } catch (e) {
            await afficherToast(
              e instanceof ErreurApi ? e.message : 'Erreur lors de la suppression.',
              'danger'
            );
          } finally {
            envoi.value = false;
          }
        },
      },
    ],
  });
  await alerte.present();
}

onMounted(preparer);
</script>