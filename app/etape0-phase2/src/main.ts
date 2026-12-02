import { createApp } from 'vue';
import { IonicVue } from '@ionic/vue';
import App from './App.vue';
import router from './router';
import { restaurerProfil } from './composables/useProfil';
import { restaurerSession } from './composables/useAuth';
import { defineCustomElements } from '@ionic/pwa-elements/loader';
defineCustomElements(window);


/* CSS indispensable au fonctionnement des composants Ionic */
import '@ionic/vue/css/core.css';
/* CSS de base (mise en forme minimale du texte et des titres) */
import '@ionic/vue/css/normalize.css';
import '@ionic/vue/css/structure.css';
import '@ionic/vue/css/typography.css';
/* Classes utilitaires : ion-padding, ion-text-center, ion-margin-top... */
import '@ionic/vue/css/padding.css';
import '@ionic/vue/css/text-alignment.css';
import '@ionic/vue/css/flex-utils.css';
import '@ionic/vue/css/display.css';
/* Mode sombre automatique selon le réglage du téléphone */
import '@ionic/vue/css/palettes/dark.system.css';

/* Couleurs de l'application */
import './theme/variables.css';

/*
 * Démarrage (phase 2). L'ordre compte :
 * il faut savoir QUI est connectée avant de charger son profil,
 * et avant que le routeur choisisse la première page (garde de connexion).
 */
async function demarrer(): Promise<void> {
  await restaurerSession();   // ① qui est connectée ? (A)
  await restaurerProfil();    // ② son profil (B)

  const app = createApp(App)
    .use(IonicVue)   // active Ionic dans Vue
    .use(router);    // active la navigation (la garde s'exécute ici)

  await router.isReady();     // ③ le routeur a choisi la première page
  app.mount('#app');
}

demarrer();
