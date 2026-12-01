// src/composables/useNotes.ts
import { ref } from 'vue';
import type { Note, NouvelleNote, Tag, Urgence } from '@/types/cycle';
import api from '@/services/api';

// ---------- ÉTAT PARTAGÉ (hors de la fonction) ----------
// Toutes les pages qui appellent useNotes() lisent et modifient ces deux listes.
const notes = ref<Note[]>([]);
const tags = ref<Tag[]>([]);

// Petite fonction privée (pas exportée) : on trie à un seul endroit.
/** Du plus récent au plus ancien ; à date égale, le dernier créé d'abord (comme le serveur). */
function trier(liste: Note[]): Note[] {
  // [...liste] = une COPIE : sort() modifie le tableau, on ne veut pas toucher à l'original
  return [...liste].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
}

// ---------- TEXTES AFFICHÉS ----------
// switch EXHAUSTIF : un case par valeur de Urgence, et PAS de default.
// Si on ajoute 'critique' au type sans l'écrire ici, TypeScript refuse de compiler.
export function libelleUrgence(u: Urgence): string {
  switch (u) {
    case 'faible':
      return 'Faible';
    case 'normale':
      return 'Normale';
    case 'haute':
      return 'Haute';
  }
}

export function useNotes() {
  /** Remplace toute la liste par ce que dit l'API. */
  async function charger(): Promise<void> {
    notes.value = trier(await api.getNotes());   // 1. on attend l'API  2. on trie  3. on range
  }

  /** Les tags ne changent presque jamais : on ne les charge qu'une fois. */
  async function chargerTags(): Promise<void> {
    if (tags.value.length > 0) return;           // déjà là : on ne refait pas la requête
    tags.value = await api.getTags();            // (si ça échoue, tags reste vide => on pourra réessayer)
  }

  /** Envoie la note à l'API, puis l'ajoute à la liste affichée. */
  async function ajouter(nouvelle: NouvelleNote): Promise<Note> {
    const creee = await api.creerNote(nouvelle);          // si l'API refuse (422), l'erreur remonte à la page
    notes.value = trier([...notes.value, creee]);         // nouvelle liste = anciennes + la créée, triée
    return creee;                                         // la page peut s'en servir (ex. message « note n°5 créée »)
  }

  /** Demande à l'API de supprimer, puis retire la note de la liste affichée. */
  async function supprimer(id: number): Promise<void> {
    await api.supprimerNote(id);                          // on attend la confirmation du serveur
    notes.value = notes.value.filter((n) => n.id !== id); // puis on garde toutes les notes SAUF celle-là
  }

  // On renvoie ce que les pages ont le droit d'utiliser
  return { notes, tags, charger, chargerTags, ajouter, supprimer };
}