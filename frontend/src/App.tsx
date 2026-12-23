import { useCallback, useEffect, useState } from 'react'
import './App.css'

const API_BASE = 'http://localhost:3001/api/caisse'

type Role = 'TRESORIERE' | 'PRESIDENTE' | 'MEMBRE'

const ROLES: Role[] = ['TRESORIERE', 'PRESIDENTE', 'MEMBRE']

const DEFAULT_USER: Record<Role, string> = {
  TRESORIERE: 'Mariama Sow',
  PRESIDENTE: 'Aminata Fall',
  MEMBRE: 'Awa Diallo',
}

interface Membre {
  id: string
  nom: string
  role: Role
  solde: number
}

interface Cotisation {
  id: string
  membre: string
  montant: number
  referenceRecu: string
  libelle?: string
  createdAt: string
  recordedBy: Role
  recordedByUser?: string
}

interface AuditEntry {
  id: string
  action: string
  acteur: { role: Role; user?: string }
  cible: { membre: string }
  montant: number
  referenceRecu: string
  createdAt: string
}

interface Solde {
  solde: number
  global: number
}

type MessageKind = 'success' | 'error'
type Message = { text: string; kind: MessageKind } | null

function App() {
  const [role, setRole] = useState<Role>('TRESORIERE')
  const [user, setUser] = useState(DEFAULT_USER.TRESORIERE)
  const [membres, setMembres] = useState<Membre[]>([])
  const [cotisations, setCotisations] = useState<Cotisation[]>([])
  const [audit, setAudit] = useState<AuditEntry[]>([])
  const [solde, setSolde] = useState<Solde>({ solde: 0, global: 0 })
  const [message, setMessage] = useState<Message>(null)
  const [loading, setLoading] = useState(false)

  const [formValues, setFormValues] = useState({
    membre: user,
    montant: '',
    referenceRecu: '',
    libelle: '',
  })

  const headers = { 'X-Role': role, 'X-User': user }

  const setMsg = useCallback((text: string, kind: MessageKind) => {
    setMessage({ text, kind })
    setTimeout(() => setMessage(null), 5000)
  }, [])

  const fetchJson = useCallback(async (path: string, init?: RequestInit) => {
    const response = await fetch(`${API_BASE}${path}`, {
      headers: { ...headers, ...(init?.headers || {}) },
      ...init,
    })
    const body = await response.json()
    if (!response.ok) {
      const err = body?.error || body
      throw new Error(typeof err === 'string' ? err : err?.message || `Erreur ${response.status}`)
    }
    return body
  }, [headers])

  const chargerDonnees = useCallback(async () => {
    setLoading(true)
    try {
      await Promise.all([
        fetchJson('/membres').then(({ data }) => setMembres(data)),
        fetchJson('/solde').then(({ data }) => setSolde(data)),
        fetchJson('/cotisations').then(({ data }) => setCotisations(data)),
      ])
      if (role === 'TRESORIERE' || role === 'PRESIDENTE') {
        fetchJson('/audit').then(({ data }) => setAudit(data))
      }
    } catch (error) {
      setMsg(error instanceof Error ? error.message : 'Échec du chargement.', 'error')
    } finally {
      setLoading(false)
    }
  }, [role, fetchJson, setMsg])

  useEffect(() => {
    setUser(DEFAULT_USER[role])
    chargerDonnees()
  }, [role, chargerDonnees])

  const basculerRole = (r: Role) => {
    setRole(r)
    setFormValues({ ...formValues, membre: DEFAULT_USER[r] })
  }

  const enregistrer = async (event: React.FormEvent) => {
    event.preventDefault()
    if (role !== 'TRESORIERE') return
    setLoading(true)
    try {
      await fetchJson('/cotisations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          membre: formValues.membre,
          montant: Number(formValues.montant),
          referenceRecu: formValues.referenceRecu,
          libelle: formValues.libelle || undefined,
        }),
      })
      setMsg('Cotisation enregistrée avec succès.', 'success')
      setFormValues({ ...formValues, montant: '', referenceRecu: '', libelle: '' })
      await chargerDonnees()
    } catch (error) {
      setMsg(error instanceof Error ? error.message : 'Échec de l\'enregistrement.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const cotisationsAFichier = role === 'MEMBRE'
    ? cotisations.filter((c) => c.membre === user)
    : [...cotisations].reverse()

  const peutVoirAudit = role !== 'MEMBRE'

  return (
    <div className="app">
      <header className="bar">
        <h1>Caisse Sociale — Femmes Espoir</h1>
        <div className="role-picker">
          <label>Rôle simulé :</label>
          <select value={role} onChange={(e) => basculerRole(e.target.value as Role)}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r === 'TRESORIERE' ? 'Trésorière' : r === 'PRESIDENTE' ? 'Présidente' : 'Membre'} ({r})
              </option>
            ))}
          </select>
          <span className="sep">|</span>
          <label>Utilisateur :</label>
          <select value={user} onChange={(e) => setUser(e.target.value)}>
            {membres.map((m) => (
              <option key={m.id} value={m.nom}>
                {m.nom} — {m.role}
              </option>
            ))}
          </select>
        </div>
      </header>

      <main>
        <section className="kpis">
          <div className="card">
            <div className="label">Solde global de la caisse</div>
            <div className="value">{solde.global.toLocaleString('fr-FR')} FCFA</div>
          </div>
          <div className="card">
            <div className="label">Nombre de cotisations</div>
            <div className="value">{cotisations.length}</div>
          </div>
          <div className="card">
            <div className="label">Membres actifs</div>
            <div className="value">{membres.length}</div>
          </div>
          {role === 'MEMBRE' && (
            <div className="card perso">
              <div className="label">Votre solde personnel ({user})</div>
              <div className="value">{solde.solde.toLocaleString('fr-FR')} FCFA</div>
            </div>
          )}
        </section>

        {message && (
          <div className={`alert alert-${message.kind}`}>{message.text}</div>
        )}

        <section className="panel">
          <h2>Enregistrer une cotisation</h2>
          <p className="hint">Réservé à la Trésorière.</p>
          <form onSubmit={enregistrer}>
            <div className="field">
              <label>Membre</label>
              <select
                value={formValues.membre}
                onChange={(e) => setFormValues({ ...formValues, membre: e.target.value })}
              >
                {membres.map((m) => (
                  <option key={m.id} value={m.nom}>
                    {m.nom} — {m.role} (solde {m.solde.toLocaleString('fr-FR')} FCFA)
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Montant (FCFA)</label>
              <input
                type="number"
                min="1"
                max="5000000"
                value={formValues.montant}
                onChange={(e) => setFormValues({ ...formValues, montant: e.target.value })}
                placeholder="ex. 50000"
              />
            </div>
            <div className="field">
              <label>Référence de reçu</label>
              <input
                type="text"
                value={formValues.referenceRecu}
                onChange={(e) => setFormValues({ ...formValues, referenceRecu: e.target.value })}
                placeholder="ex. REC-2026-010"
              />
            </div>
            <div className="field">
              <label>Libellé</label>
              <input
                type="text"
                value={formValues.libelle}
                onChange={(e) => setFormValues({ ...formValues, libelle: e.target.value })}
                placeholder="ex. Cotisation mensuelle"
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={role !== 'TRESORIERE' || loading}>
              Enregistrer la cotisation
            </button>
          </form>
          {role !== 'TRESORIERE' && (
            <p className="hint info">Seule la Trésorière peut enregistrer une cotisation.</p>
          )}
        </section>

        <section className="panel">
          <h2>
            {role === 'MEMBRE' ? 'Vos cotisations' : 'Historique des cotisations'}
          </h2>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Membre</th>
                <th>Montant</th>
                <th>Référence reçu</th>
                <th>Libellé</th>
                <th>Enregistré par</th>
              </tr>
            </thead>
            <tbody>
              {cotisationsAFichier.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty">Aucune cotisation.</td>
                </tr>
              ) : (
                cotisationsAFichier.map((c) => (
                  <tr key={c.id}>
                    <td>{new Date(c.createdAt).toLocaleString('fr-FR')}</td>
                    <td>{c.membre}</td>
                    <td>{c.montant.toLocaleString('fr-FR')} FCFA</td>
                    <td>{c.referenceRecu}</td>
                    <td>{c.libelle || '—'}</td>
                    <td>{c.recordedByUser || c.recordedBy}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>

        {peutVoirAudit && (
          <section className="panel">
            <h2>Journal d'audit</h2>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Action</th>
                  <th>Acteur</th>
                  <th>Cible</th>
                  <th>Montant</th>
                  <th>Référence reçu</th>
                </tr>
              </thead>
              <tbody>
                {audit.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="empty">Aucune entrée d'audit.</td>
                  </tr>
                ) : (
                  audit.map((e) => (
                    <tr key={e.id}>
                      <td>{new Date(e.createdAt).toLocaleString('fr-FR')}</td>
                      <td>{e.action}</td>
                      <td>{e.acteur.user || e.acteur.role}</td>
                      <td>{e.cible.membre}</td>
                      <td>{e.montant.toLocaleString('fr-FR')} FCFA</td>
                      <td>{e.referenceRecu}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>
        )}
      </main>

      <footer className="bar">
        Caisse Sociale · MVP Sprint 1 · React + Vite + Node.js/Express
      </footer>
    </div>
  )
}

export default App
