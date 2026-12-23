import { randomUUID } from 'node:crypto'
import { ConflictError, ForbiddenError } from '../../shared/errors.js'
import type {
  AuditEntry,
  CaisseActor,
  Cotisation,
  CreateCotisationInput,
  Membre,
  Role,
} from './types.js'

const MEMBRES_SEED: Membre[] = [
  { id: 'm-1', nom: 'Mariama Sow', role: 'TRESORIERE', solde: 0 },
  { id: 'm-2', nom: 'Aminata Fall', role: 'PRESIDENTE', solde: 0 },
  { id: 'm-3', nom: 'Awa Diallo', role: 'MEMBRE', solde: 0 },
  { id: 'm-4', nom: 'Fatou Ndiaye', role: 'MEMBRE', solde: 0 },
]

const COTISATIONS_SEED: CreateCotisationInput[] = [
  { membre: 'Awa Diallo', montant: 100000, referenceRecu: 'REC-2026-001', libelle: 'Cotisation mensuelle janvier' },
  { membre: 'Fatou Ndiaye', montant: 200000, referenceRecu: 'REC-2026-002', libelle: 'Cotisation mensuelle janvier' },
  { membre: 'Awa Diallo', montant: 50000, referenceRecu: 'REC-2026-003', libelle: 'Cotisation volontaire f\u00e9vrier' },
]

const ACTEUR_SEED: CaisseActor = { role: 'TRESORIERE', user: 'Mariama Sow' }

export class CaisseStore {
  private membres = new Map<string, Membre>()
  private cotisations: Cotisation[] = []
  private audit: AuditEntry[] = []
  private references = new Set<string>()

  constructor() {
    for (const membre of MEMBRES_SEED) {
      this.membres.set(membre.id, { ...membre })
    }
    for (const input of COTISATIONS_SEED) {
      void this.creerCotisation(input, ACTEUR_SEED)
    }
  }

  getMembres(): Membre[] {
    return Array.from(this.membres.values())
  }

  getMembreParNom(nom: string): Membre | undefined {
    return Array.from(this.membres.values()).find((m) => m.nom === nom)
  }

  getSoldeGlobal(): number {
    return this.cotisations.reduce((total, c) => total + c.montant, 0)
  }

  getSoldeMembre(nom: string): number {
    return this.cotisations
      .filter((c) => c.membre === nom)
      .reduce((total, c) => total + c.montant, 0)
  }

  listCotisations(acteur: CaisseActor): Cotisation[] {
    if (acteur.role === 'MEMBRE') {
      return this.cotisations.filter((c) => c.membre === acteur.user)
    }
    return [...this.cotisations].reverse()
  }

  getAudit(acteur: CaisseActor): AuditEntry[] {
    if (acteur.role === 'MEMBRE') {
      throw new ForbiddenError("Le journal d'audit est r\u00e9serv\u00e9 \u00e0 la Tr\u00e9sori\u00e8re et \u00e0 la Pr\u00e9sidente.")
    }
    return [...this.audit].reverse()
  }

  creerCotisation(input: CreateCotisationInput, acteur: CaisseActor): {
    cotisation: Cotisation
    audit: AuditEntry
  } {
    if (this.references.has(input.referenceRecu)) {
      throw new ConflictError(
        `La r\u00e9f\u00e9rence de reçu ${input.referenceRecu} est d\u00e9j\u00e0 enregistr\u00e9e.`,
        undefined,
        'RECEIPT_ALREADY_USED',
      )
    }

    const membre = this.getMembreParNom(input.membre)
    if (!membre) {
      throw new Error(`Membre introuvable : ${input.membre}`)
    }

    const maintenant = new Date().toISOString()
    const id = randomUUID()
    const cotisation: Cotisation = {
      id,
      membre: input.membre,
      montant: input.montant,
      referenceRecu: input.referenceRecu,
      libelle: input.libelle,
      createdAt: maintenant,
      recordedBy: acteur.role,
      recordedByUser: acteur.user,
    }

    this.references.add(input.referenceRecu)
    this.cotisations.push(cotisation)
    membre.solde += input.montant

    const audit: AuditEntry = {
      id: randomUUID(),
      action: 'enregistrement.cotisation',
      acteur: { role: acteur.role, user: acteur.user },
      cible: { membre: input.membre },
      montant: input.montant,
      referenceRecu: input.referenceRecu,
      createdAt: maintenant,
    }
    this.audit.push(audit)

    return { cotisation, audit }
  }
}

export const caisseStore = new CaisseStore()
