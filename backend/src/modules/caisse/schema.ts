import { z } from 'zod'

export const createCotisationSchema = z.object({
  membre: z.string().min(1, 'Le nom du membre est obligatoire.'),
  montant: z
    .number()
    .int('Le montant doit être un entier.')
    .positive('Le montant doit être strictement positif.')
    .max(5_000_000, 'Le montant ne peut pas dépasser 5 000 000 FCFA.'),
  referenceRecu: z.string().min(1, 'La référence de reçu est obligatoire.'),
  libelle: z.string().optional(),
})

export const listCotisationsQuerySchema = z.object({
  membre: z.string().optional(),
})
