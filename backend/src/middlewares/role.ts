import type { Request, RequestHandler } from 'express'
import { ForbiddenError, UnauthorizedError } from '../shared/errors.js'

export type Role = 'TRESORIERE' | 'PRESIDENTE' | 'MEMBRE'

const ROLES: Role[] = ['TRESORIERE', 'PRESIDENTE', 'MEMBRE']

export function identificateurRole(request: Request): { role: Role; user?: string } | undefined {
  const role = request.header('x-role') as Role | undefined
  if (!role || !ROLES.includes(role)) {
    return undefined
  }
  const user = request.header('x-user')?.trim() || undefined
  return { role, user }
}

export function resoudreRole(request: Request): { role: Role; user?: string } {
  const resolu = identificateurRole(request)
  if (!resolu) {
    throw new UnauthorizedError("Rôle simulé manquant ou invalide (en-tête X-Role : TRESORIERE, PRESIDENTE, MEMBRE).")
  }
  request.role = resolu.role
  request.user = resolu.user
  return resolu
}

export const identifierRole: RequestHandler = (request, _response, next) => {
  resoudreRole(request)
  next()
}

export function autoriser(...roles: Role[]): RequestHandler {
  return (request, _response, next) => {
    if (!request.role) {
      return next(new UnauthorizedError('Rôle non identifié.'))
    }
    if (!roles.includes(request.role)) {
      return next(new ForbiddenError("Vous ne disposez pas de cette autorisation."))
    }
    next()
  }
}
