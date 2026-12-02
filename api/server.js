/*
 * Mini-API « Cycle » — même principe que l'API Gargote du TP.
 * Aucune dépendance : lancer avec   node server.js
 * Écoute sur http://localhost:3000/api
 *
 * Les données vivent en mémoire : un redémarrage remet les données d'exemple.
 * Toutes les dates sont des chaînes "AAAA-MM-JJ".
 *
 * ORGANISATION (pour travailler à deux sans conflit Git) :
 *   - Personne A ne modifie que les blocs marqués « CYCLES ».
 *   - Personne B ne modifie que les blocs marqués « JOURNAL ».
 *   - Le reste (outils, serveur) est commun : on n'y touche qu'à deux.
 */
const http = require('http');
const { URL } = require('url');

const PORT = process.env.PORT || 3000;
const LATENCE_MS = Number(process.env.LATENCE_MS || 300); // simule un réseau mobile

/* ------------------------------------------------------------------ */
/*  Outils communs                                                     */
/* ------------------------------------------------------------------ */

/** Date locale -> "2026-11-27" (pas toISOString, qui est en UTC) */
function versTexte(date) {
  const a = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const j = String(date.getDate()).padStart(2, '0');
  return `${a}-${m}-${j}`;
}

/** Il y a n jours -> "AAAA-MM-JJ"  (ilYa(0) = aujourd'hui) */
function ilYa(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return versTexte(d);
}

/** true si s est une vraie date "AAAA-MM-JJ" (refuse "2026-02-30") */
function estDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00');
  return !Number.isNaN(d.getTime()) && versTexte(d) === s;
}

function aujourdhui() {
  return versTexte(new Date());
}

/** L'uid envoyé par l'app, ou null */
function utilisateurDe(req) {
  const uid = req.headers['x-utilisateur'];
  return typeof uid === 'string' && uid !== '' ? uid : null;
}

function envoyer(res, statut, donnees) {
  const corps = donnees === undefined ? '' : JSON.stringify(donnees);
  setTimeout(() => {
    res.writeHead(statut, {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Utilisateur',
    });
    res.end(corps);
  }, LATENCE_MS);
}

function lireCorps(req) {
  return new Promise((resolve) => {
    let brut = '';
    req.on('data', (morceau) => (brut += morceau));
    req.on('end', () => {
      if (!brut) return resolve({});
      try { resolve(JSON.parse(brut)); } catch { resolve(null); }
    });
  });
}

/* ------------------------------------------------------------------ */
/*  Données CYCLES (personne A)                                        */
/* ------------------------------------------------------------------ */
// Calculées à partir d'aujourd'hui pour que la démo soit toujours réaliste :
// 3 cycles de 29 jours, le dernier a commencé il y a 12 jours (=> « Jour 13 »).
let cycles = [
  { id: 1, utilisateur: 'demo', debut: ilYa(70), fin: ilYa(66) },
  { id: 2, utilisateur: 'demo', debut: ilYa(41), fin: ilYa(36) },
  { id: 3, utilisateur: 'demo', debut: ilYa(12), fin: ilYa(7) },
];
let prochainIdCycle = cycles.length + 1;

function sansUtilisateurCycle(c) {
  const { utilisateur, ...reste } = c;
  return reste;
}

/* ------------------------------------------------------------------ */
/*  Données JOURNAL (personne B)                                       */
/* ------------------------------------------------------------------ */
const fs = require('fs');
const path = require('path');

const DOSSIER_PHOTOS = path.join(__dirname, 'photos');
fs.mkdirSync(DOSSIER_PHOTOS, { recursive: true });

const TAILLE_MAX_PHOTO_OCTETS = 2 * 1024 * 1024; // 2 Mo
const PREFIXE_JPEG_BASE64 = 'data:image/jpeg;base64,';

const symptomes = [
  { id: 1, nom: 'Crampes' },
  { id: 2, nom: 'Maux de tête' },
  { id: 3, nom: 'Ballonnements' },
  { id: 4, nom: 'Fatigue' },
  { id: 5, nom: 'Acné' },
  { id: 6, nom: 'Seins sensibles' },
];

// Stocké avec des identifiants ; renvoyé avec les symptômes complets (voir avecSymptomes).
let journal = [
  {
    id: 1,
    utilisateur: 'demo',
    date: ilYa(11),
    flux: 'abondant',
    humeur: 'fatiguee',
    symptome_ids: [1, 4],
    note: 'Grosse journée.',
    photo: null,
  },
  {
    id: 2,
    utilisateur: 'demo',
    date: ilYa(8),
    flux: 'leger',
    humeur: 'bien',
    symptome_ids: [],
    note: '',
    photo: null,
  },
];
let prochainIdEntree = journal.length + 1;

/** Comme avecCategorie dans la gargote : remplace symptome_ids par les objets et retire utilisateur */
function avecSymptomes(entree) {
  const { symptome_ids, utilisateur, ...reste } = entree;
  return {
    ...reste,
    photo: reste.photo ?? null,
    symptomes: symptomes.filter((s) => symptome_ids.includes(s.id)),
  };
}

// Valeurs autorisées (les mêmes que les types Flux et Humeur de cycle.ts)
const FLUX = ['leger', 'moyen', 'abondant'];
const HUMEURS = ['bien', 'fatiguee', 'triste', 'irritable', 'anxieuse'];

/** Renvoie un objet d'erreurs { champ: "texte" } ; vide si tout est correct. */
function validerEntree(corps) {
  const erreurs = {};

  if (!estDate(corps.date)) {
    erreurs.date = 'La date est absente ou invalide.';
  }

  // flux et humeur sont facultatifs (null), mais s'ils sont donnés ils doivent être dans la liste
  if (corps.flux != null && !FLUX.includes(corps.flux)) {
    erreurs.flux = `Le flux doit être : ${FLUX.join(', ')}.`;
  }
  if (corps.humeur != null && !HUMEURS.includes(corps.humeur)) {
    erreurs.humeur = `L'humeur doit être : ${HUMEURS.join(', ')}.`;
  }

  // symptome_ids : facultatif, mais doit être un tableau d'identifiants qui existent
  if (corps.symptome_ids !== undefined) {
    if (!Array.isArray(corps.symptome_ids)) {
      erreurs.symptome_ids = 'symptome_ids doit être un tableau.';
    } else if (!corps.symptome_ids.every((id) => symptomes.some((s) => s.id === id))) {
      erreurs.symptome_ids = "Un des symptômes n'existe pas.";
    }
  }

  if (corps.note !== undefined && typeof corps.note !== 'string') {
    erreurs.note = 'La note doit être un texte.';
  }

  if (corps.photo !== undefined && corps.photo !== null && typeof corps.photo !== 'string') {
    erreurs.photo = 'La photo doit être un nom de fichier ou null.';
  }

  return erreurs;
}

/* ------------------------------------------------------------------ */
/*  Routes                                                             */
/* ------------------------------------------------------------------ */
async function router(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const chemin = url.pathname.replace(/\/+$/, '');
  const m = req.method;
  let r;

  if (m === 'OPTIONS') return envoyer(res, 204);

  const uid = utilisateurDe(req);
  const libre = chemin === '/api/symptomes' || chemin.startsWith('/api/photos/');
  if (!uid && !libre) {
    return envoyer(res, 401, { message: 'Connexion requise.' });
  }

  /* ===================== CYCLES (personne A) ===================== */

  const mesCycles = cycles.filter((c) => c.utilisateur === uid);

  // GET /api/cycles   -> du plus récent au plus ancien
  if (m === 'GET' && chemin === '/api/cycles') {
    const tries = [...mesCycles]
      .sort((a, b) => b.debut.localeCompare(a.debut))
      .map(sansUtilisateurCycle);
    return envoyer(res, 200, tries);
  }

  // POST /api/cycles   { debut: "2026-11-28" }
  if (m === 'POST' && chemin === '/api/cycles') {
    const corps = await lireCorps(req);
    if (corps === null) return envoyer(res, 400, { message: 'JSON invalide.' });

    const erreurs = {};
    if (!estDate(corps.debut)) {
      erreurs.debut = 'La date de debut est invalide';
    } else if (corps.debut > aujourdhui()) {
      erreurs.debut = 'La date ne peut pas etre une date apres aujourd hui';
    } else if (mesCycles.some((c) => c.fin === null)) {
      erreurs.debut = 'Le precedent cycle devrait etre termine avant d enregistrer un nouveau';
    }

    if (Object.keys(erreurs).length) {
      return envoyer(res, 422, { message: 'Donnees invalides.', erreurs });
    }

    const cycle = {
      id: prochainIdCycle++,
      utilisateur: uid,
      debut: corps.debut,
      fin: null,
    };
    cycles.push(cycle);
    return envoyer(res, 201, sansUtilisateurCycle(cycle));
  }

  // PATCH /api/cycles/:id   { fin: "2026-12-02" }
  if (m === 'PATCH' && (r = chemin.match(/^\/api\/cycles\/(\d+)$/))) {
    const cycle = mesCycles.find((c) => c.id === Number(r[1]));
    if (!cycle) return envoyer(res, 404, { message: 'Cycle introuvable.' });

    const corps = await lireCorps(req);
    if (corps === null) return envoyer(res, 400, { message: 'JSON invalide.' });

    const erreurs = {};
    if (!estDate(corps.fin)) {
      erreurs.fin = 'La date de fin est invalide';
    } else if (corps.fin < cycle.debut) {
      erreurs.fin = 'La fin ne peut pas etre avant le debut des regles';
    } else if (corps.fin > aujourdhui()) {
      erreurs.fin = 'La date ne peut pas etre une date apres aujourd hui';
    }

    if (Object.keys(erreurs).length) {
      return envoyer(res, 422, { message: 'Données invalides.', erreurs });
    }

    cycle.fin = corps.fin;
    return envoyer(res, 200, sansUtilisateurCycle(cycle));
  }

  // DELETE /api/cycles/:id
  if (m === 'DELETE' && (r = chemin.match(/^\/api\/cycles\/(\d+)$/))) {
    const existe = mesCycles.some((c) => c.id === Number(r[1]));
    if (!existe) return envoyer(res, 404, { message: 'Cycle introuvable.' });

    cycles = cycles.filter((c) => c.id !== Number(r[1]));
    return envoyer(res, 204);
  }

  /* ==================== JOURNAL (personne B) ===================== */

  // GET /api/symptomes
  if (m === 'GET' && chemin === '/api/symptomes') {
    return envoyer(res, 200, symptomes);
  }

  // POST /api/photos   { image: "data:image/jpeg;base64,..." }
  if (m === 'POST' && chemin === '/api/photos') {
    const corps = await lireCorps(req);
    if (corps === null) return envoyer(res, 400, { message: 'JSON invalide.' });

    if (typeof corps.image !== 'string' || !corps.image.startsWith(PREFIXE_JPEG_BASE64)) {
      return envoyer(res, 422, {
        message: 'Format photo invalide.',
        erreurs: { image: 'La photo doit être encodée en data:image/jpeg;base64,...' },
      });
    }

    const base64Brut = corps.image.slice(PREFIXE_JPEG_BASE64.length).trim();
    if (!base64Brut) {
      return envoyer(res, 422, {
        message: 'Photo vide.',
        erreurs: { image: 'Aucune donnée image reçue.' },
      });
    }

    const octets = Buffer.from(base64Brut, 'base64');
    if (octets.length === 0) {
      return envoyer(res, 422, {
        message: 'Base64 invalide.',
        erreurs: { image: 'Impossible de décoder la photo.' },
      });
    }

    if (octets.length > TAILLE_MAX_PHOTO_OCTETS) {
      return envoyer(res, 413, {
        message: 'La photo dépasse la limite autorisée de 2 Mo.',
      });
    }

    const uidPropre = String(uid).replace(/[^a-zA-Z0-9_-]/g, '');
    const nom = `${uidPropre || 'user'}-${Date.now()}.jpg`;
    fs.writeFileSync(path.join(DOSSIER_PHOTOS, nom), octets);

    return envoyer(res, 201, { nom });
  }

  // GET /api/photos/:nom
  if (m === 'GET' && (r = chemin.match(/^\/api\/photos\/([^/]+)$/))) {
    const nom = decodeURIComponent(r[1]);
    if (!/^[a-zA-Z0-9_-]+\.jpg$/.test(nom)) {
      return envoyer(res, 404, { message: 'Photo introuvable.' });
    }

    const fichier = path.join(DOSSIER_PHOTOS, nom);
    if (!fs.existsSync(fichier)) {
      return envoyer(res, 404, { message: 'Photo introuvable.' });
    }

    const octets = fs.readFileSync(fichier);
    return setTimeout(() => {
      res.writeHead(200, {
        'Content-Type': 'image/jpeg',
        'Content-Length': octets.length,
        'Access-Control-Allow-Origin': '*',
      });
      res.end(octets);
    }, LATENCE_MS);
  }

  const monJournal = journal.filter((e) => e.utilisateur === uid);

  // GET /api/journal          ?date=2026-11-27   -> du plus récent au plus ancien
  if (m === 'GET' && chemin === '/api/journal') {
    const date = url.searchParams.get('date');
    const liste = date ? monJournal.filter((e) => e.date === date) : monJournal;
    const tries = [...liste].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
    return envoyer(res, 200, tries.map(avecSymptomes));
  }

  // GET /api/journal/:id
  if (m === 'GET' && (r = chemin.match(/^\/api\/journal\/(\d+)$/))) {
    const entree = monJournal.find((e) => e.id === Number(r[1]));
    if (!entree) return envoyer(res, 404, { message: 'Entrée introuvable.' });
    return envoyer(res, 200, avecSymptomes(entree));
  }

  // POST /api/journal   { date, flux, humeur, symptome_ids, note, photo }
  if (m === 'POST' && chemin === '/api/journal') {
    const corps = await lireCorps(req);
    if (corps === null) return envoyer(res, 400, { message: 'JSON invalide.' });

    const erreurs = validerEntree(corps);
    if (Object.keys(erreurs).length) {
      return envoyer(res, 422, { message: 'Données invalides.', erreurs });
    }

    const entree = {
      id: prochainIdEntree++,
      utilisateur: uid,
      date: corps.date,
      flux: corps.flux ?? null,
      humeur: corps.humeur ?? null,
      symptome_ids: corps.symptome_ids ?? [],
      note: (corps.note ?? '').trim(),
      photo: corps.photo ?? null,
    };
    journal.push(entree);
    return envoyer(res, 201, avecSymptomes(entree)); // avec les symptômes complets
  }

  // DELETE /api/journal/:id
  if (m === 'DELETE' && (r = chemin.match(/^\/api\/journal\/(\d+)$/))) {
    const existe = monJournal.some((e) => e.id === Number(r[1]));
    if (!existe) return envoyer(res, 404, { message: 'Entrée introuvable.' });

    journal = journal.filter((e) => e.id !== Number(r[1]));
    return envoyer(res, 204);
  }

  /* =============================================================== */

  return envoyer(res, 404, { message: `Route inconnue : ${m} ${chemin}` });
}

http.createServer((req, res) => {
  router(req, res).catch((e) => {
    console.error(e);
    envoyer(res, 500, { message: 'Erreur interne.' });
  });
}).listen(PORT, () => {
  console.log(`API Cycle prête sur http://localhost:${PORT}/api (aujourd'hui : ${aujourdhui()})`);
  console.log('Routes : GET /api/cycles, GET /api/symptomes, GET /api/journal');
});