import type { Cycle, Phase, Profil, Prediction } from "@/types/cycle";

function versTexte(date: Date): string {
  const a = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const j = String(date.getDate()).padStart(2, "0");
  return `${a}-${m}-${j}`;
}

function versDate(texte: string): Date {
  const date = new Date(texte + "T00:00:00");
  return date;
}

export function ajouterJours(date: string, n: number): string {
  const dateToDate = versDate(date);
  dateToDate.setDate(dateToDate.getDate() + n);
  return versTexte(dateToDate);
}

export function ecartEnJours(a: string, b: string): number {
  const ms = versDate(b).getTime() - versDate(a).getTime();
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

export function libellePhase(p: Phase): string {
  switch (p) {
    case "regles":
      return "En regles";
    case "folliculaire":
      return "Phase folliculaire";
    case "ovulation":
      return "Ovulation";
    case "luteale":
      return "Phase luteale";
  }
}

export function phaseDuJour(
  jour: number,
  dureeCycle: number,
  dureeRegles: number,
): Phase {
  const jourOvulation = dureeCycle - 13;

  if (jour <= dureeRegles) return "regles";
  if (jour < jourOvulation - 1) return "folliculaire";
  if (jour <= jourOvulation + 1) return "ovulation";
  return "luteale";
}

export function dureeMoyenne(cycles: Cycle[], defaut: number): number {
  if (cycles.length < 2) return defaut;

  const debuts = cycles.map((c) => c.debut).sort();

  let total = 0;
  for (let i = 1; i < debuts.length; i++) {
    total += ecartEnJours(debuts[i - 1], debuts[i]);
  }

  return Math.round(total / (debuts.length - 1));
}

export function predire(
  cycles: Cycle[],
  profil: Profil,
  aujourdhui: string,
): Prediction | null {
  if (cycles.length === 0) return null;

  const debuts = cycles.map((c) => c.debut).sort();

  const dernierDebut = debuts[debuts.length - 1];
  const duree = dureeMoyenne(cycles, profil.dureeCycle);

  const jourDuCycle = ecartEnJours(dernierDebut, aujourdhui) + 1;
  const prochainesRegles = ajouterJours(dernierDebut, duree);
  const ovulation = ajouterJours(prochainesRegles, -14);

  return {
    jourDuCycle,
    phase: phaseDuJour(jourDuCycle, duree, profil.dureeRegles),
    prochainesRegles,
    joursAvantRegles: ecartEnJours(aujourdhui, prochainesRegles),
    fenetreFertile: {
      debut: ajouterJours(ovulation, -5),
      fin: ajouterJours(ovulation, 1),
    },
  };
}


export function aujourdhui(): string {
  return versTexte(new Date());
}

export function formatJour(date: string): string {
  return versDate(date).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
  });
}

export function joursDuMois(annee: number, mois: number): (string | null)[] {
  const nbJours = new Date(annee, mois, 0).getDate();
  const vides = (new Date(annee, mois - 1, 1).getDay() + 6) % 7;

  const cases: (string | null)[] = [];
  for (let i = 0; i < vides; i++) {
    cases.push(null);
  }
  for (let j = 1; j <= nbJours; j++) {
    cases.push(versTexte(new Date(annee, mois - 1, j)));
  }
  return cases;
}
