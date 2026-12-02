import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';
import TabsPage from '@/views/TabsPage.vue';
import { useProfil, restaurerProfil } from '@/composables/useProfil';

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/tabs/aujourdhui' },
  { path: '/connexion', component: () => import('@/views/ConnexionPage.vue') },
  { path: '/bienvenue', component: () => import('@/views/BienvenuePage.vue') },
  {
    path: '/tabs/',
    component: TabsPage,
    children: [
      { path: '', redirect: '/tabs/aujourdhui' },
      { path: 'aujourdhui', component: () => import('@/views/AujourdhuiPage.vue') },
      { path: 'calendrier', component: () => import('@/views/CalendrierPage.vue') },
      { path: 'calendrier/:id', component: () => import('@/views/CycleDetailPage.vue') },
      { path: 'journal', component: () => import('@/views/JournalPage.vue') },
      // 'nouveau' AVANT ':id', sinon ':id' attraperait le mot « nouveau »
      { path: 'journal/nouveau', component: () => import('@/views/EntreePage.vue') },
      { path: 'journal/:id', component: () => import('@/views/EntreePage.vue') },
      { path: 'profil', component: () => import('@/views/ProfilPage.vue') },
    ],
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

// Personne B ajoutera ici la garde : router.beforeEach(...) vers /bienvenue
// Garde : tant que le profil n'est pas configuré, on reste sur /bienvenue
router.beforeEach(async (to) => {
  await restaurerProfil(); // attend la lecture du profil sur le téléphone
  const { profil } = useProfil();

  if (!profil.value.configure && to.path !== '/bienvenue') {
    return '/bienvenue';
  }
  if (profil.value.configure && to.path === '/bienvenue') {
    return '/tabs/aujourdhui';
  }
});

export default router;
