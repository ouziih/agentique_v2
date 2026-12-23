export type Role = 'TRESORIERE' | 'PRESIDENTE' | 'MEMBRE'

export interface Membre {
  id: string
  nom: string
  role: Role
  solde: number
}

export interface Cotisation {
  id: string
  membre: string
  montant: number
  referenceRecu: string
  libelle?: string
  createdAt: string
  recordedBy: Role
  recordedByUser?: string
}

export interface AuditEntry {
  id: string
  action: string
  acteur: { role: Role; user?: string }
  cible: { membre: string }
  montant: number
  referenceRecu: string
  createdAt: string
}

export interface CreateCotisationInput {
  membre: string
  montant: number
  referenceRecu: string
  libelle?: string
}

export interface CaisseActor {
  role: Role
  user?: string
}
