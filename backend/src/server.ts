import { createServer } from 'node:http'
import { app } from './app.js'
import { env } from './config/env.js'
import { logger } from './config/logger.js'

async function bootstrap(): Promise<void> {
  const server = createServer(app)
  server.listen(env.PORT, () => {
    logger.info(
      { port: env.PORT, docs: `${env.APP_URL}/api/docs` },
      "Caisse Sociale API d\u00e9marre.",
    )
  })

  const shutdown = (signal: string) => {
    logger.info({ signal }, 'Arrêt gracieux demand\u00e9.')
    server.close(() => process.exit(0))
  }

  process.once('SIGINT', () => shutdown('SIGINT'))
  process.once('SIGTERM', () => shutdown('SIGTERM'))
}

bootstrap().catch((error) => {
  logger.fatal({ error }, 'Impossible de d\u00e9marrer le serveur.')
  process.exit(1)
})
