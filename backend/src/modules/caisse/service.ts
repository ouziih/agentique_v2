import type { Request } from 'express'
import { ForbiddenError } from '../../shared/errors.js'
import { caisseStore } from './store.js'
import type { CaisseActor, CreateCotisationInput, Role } from './types.js'

function acteurFromRequest(request: Request): CaisseActor {
  const role = (request as Request & { role?: Role }).role
  const user = (request as Request & { user?: string }).user
  if (!role) {
    throw new ForbiddenError('Rôle non identifi\u00e9.')
  }
  return { role, user }
}

export class CaisseService {
  creerCotisation(request: Request, input: CreateCotisationInput) {
    const acteur = acteurFromRequest(request)
    if (acteur.role !== 'TRESORIERE') {
      throw new ForbiddenError("Seule la Tr\u00e9sori\u00e8re peut enregistrer une cotisation.")
    }
    return caisseStore.creerCotisation(input, acteur)
  }

  listCotisations(request: Request) {
    const acteur = acteurFromRequest(request)
    return caisseStore.listCotisations(acteur)
  }

  getSolde(request: Request) {
    const acteur = acteurFromRequest(request)
    if (acteur.role === 'MEMBRE') {
      return { solde: caisseStore.getSoldeMembre(acteur.user ?? ''), global: caisseStore.getSoldeGlobal() }
    }
    return { solde: caisseStore.getSoldeGlobal(), global: caisseStore.getSoldeGlobal() }
  }

  getAudit(request: Request) {
    const acteur = acteurFromRequest(request)
    return caisseStore.getAudit(acteur)
  }

  getMembres() {
    return caisseStore.getMembres()
  }
}

export const caisseService = new CaisseService()
