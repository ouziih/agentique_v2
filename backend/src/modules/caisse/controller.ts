import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import { caisseService } from './service.js'
import type { CreateCotisationInput } from './types.js'

export const CaisseController = {
  async creer(request: Request, response: Response) {
    const input = (request as Request & { validated?: { body?: CreateCotisationInput } }).validated?.body as
      | CreateCotisationInput
      | undefined
    if (!input) {
      throw new Error('Données de cotisation manquantes.')
    }
    const { cotisation, audit } = caisseService.creerCotisation(request, input)
    return sendSuccess(
      response,
      { cotisation, audit },
      201,
    )
  },

  async lister(request: Request, response: Response) {
    const cotisations = caisseService.listCotisations(request)
    return sendSuccess(response, cotisations)
  },

  async solde(request: Request, response: Response) {
    return sendSuccess(response, caisseService.getSolde(request))
  },

  async audit(request: Request, response: Response) {
    return sendSuccess(response, caisseService.getAudit(request))
  },

  async membres(request: Request, response: Response) {
    return sendSuccess(response, caisseService.getMembres())
  },
}
