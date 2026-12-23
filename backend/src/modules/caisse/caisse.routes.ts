import { Router } from 'express'
import { identifierRole, autoriser } from '../../middlewares/role.js'
import { validateBody, validateQuery } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { CaisseController } from './controller.js'
import { createCotisationSchema, listCotisationsQuerySchema } from './schema.js'

export const caisseRouter = Router()

caisseRouter.use(identifierRole)

caisseRouter.get('/membres', autoriser('TRESORIERE', 'PRESIDENTE', 'MEMBRE'), asyncHandler(CaisseController.membres))
caisseRouter.get(
  '/solde',
  autoriser('TRESORIERE', 'PRESIDENTE', 'MEMBRE'),
  asyncHandler(CaisseController.solde),
)
caisseRouter.get(
  '/cotisations',
  autoriser('TRESORIERE', 'PRESIDENTE', 'MEMBRE'),
  validateQuery(listCotisationsQuerySchema),
  asyncHandler(CaisseController.lister),
)
caisseRouter.get('/audit', autoriser('TRESORIERE', 'PRESIDENTE'), asyncHandler(CaisseController.audit))
caisseRouter.post(
  '/cotisations',
  autoriser('TRESORIERE'),
  validateBody(createCotisationSchema),
  asyncHandler(CaisseController.creer),
)
