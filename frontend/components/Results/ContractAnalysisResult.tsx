'use client'

import { useState } from 'react'
import { StatCard } from '../UI/StatCard'
import { FileText, AlertTriangle, CheckCircle, TrendingUp, Download, Share2, Eye } from 'lucide-react'

/* ─────────────────────────────
   Types & helpers (unifiés)
───────────────────────────── */

type Money = number | null

export type Clause = {
  label: string
  present: boolean
  detail?: string
}

/** Accepte string ou différents formats d’objets renvoyés par le backend */
type AnyClause =
  | string
  | {
      label?: string
      name?: string
      title?: string
      clause?: string
      present?: boolean
      detail?: string
      text?: string
      content?: string
    }

/** Normalise toute clause en {label, present, detail} */
function normalizeClause(c: AnyClause): Clause {
  if (typeof c === 'string') {
    const title = c.split('\n', 1)[0].trim().slice(0, 80) || 'Clause'
    return { label: title, present: true, detail: c.trim() }
  }
  const label = (c.label || c.name || c.title || c.clause || 'Clause').trim()
  const detail = (c.detail || c.text || c.content || '').trim()
  const present = c.present ?? true
  return { label, present, detail: detail || undefined }
}

type Anomaly = {
  type?: string
  title: string
  description: string
  impact: 'Faible' | 'Moyen' | 'Élevé' | 'Positif' | string
}

export type ContractAnalysis = {
  meta: {
    docType?: 'contract'
    contractTitle?: string
    extractedFrom?: string
  }
  resume: {
    employer?: string
    employee?: string
    jobTitle?: string
    contractType?: 'CDI' | 'CDD' | 'Stage' | 'Freelance' | string
    startDate?: string
    endDate?: string | null
    salaryGross?: Money
    salaryNet?: Money
  }
  details: {
    workingTime?: { hoursPerWeek?: number; schedule?: string }
    trialPeriod?: { present: boolean; duration?: string }
    leavePolicy?: { annualDays?: number; notes?: string }
    salaryBreakdown?: { base?: Money; bonuses?: Money; allowances?: Money; other?: Money }
    benefits?: string[]
    clauses?: AnyClause[]            // ⚠ accepte formats variés; on normalise au rendu
    termination?: { notice?: string; causes?: string[] }
    governingLaw?: string
  }
  anomalies: Anomaly[]
  recommandations: string[]
}

export type ContractResponse = {
  fileName: string
  analysis_contract: ContractAnalysis
}

type ContractGlobal = {
  status: 'ok' | 'warning' | 'alert'
  title: string
  summary: string
  highlights: string[]
}

const moneyStr = (v?: number | null) =>
  typeof v === 'number' ? `${v.toLocaleString()} MAD` : '—'

function computeContractGlobal(a: ContractAnalysis): ContractGlobal {
  const anoms = Array.isArray(a.anomalies) ? a.anomalies : []
  const highImpact = anoms.some(x => (x.impact || '').toLowerCase() === 'élevé')
  const hasWarnings = highImpact || anoms.length > 0

  const status: ContractGlobal['status'] =
    highImpact ? 'alert' : hasWarnings ? 'warning' : 'ok'

  const title =
    status === 'ok' ? 'Contrat cohérent'
    : status === 'warning' ? 'Contrat à vérifier'
    : 'Points critiques à corriger'

  const t = a.details
  const r = a.resume

  // synthèse narrative
  const summary = [
    r.employee ? `${r.employee}` : 'Le salarié',
    r.jobTitle ? `en qualité de ${r.jobTitle}` : '',
    r.employer ? `au sein de ${r.employer}` : '',
    r.contractType ? `est engagé sous ${r.contractType}` : '',
    r.startDate ? `à compter du ${r.startDate}` : '',
    r.salaryGross != null ? `avec un salaire brut mensuel de ${moneyStr(r.salaryGross)}` : '',
    '.',
  ].join(' ').replace(/\s+\./, '.')

  const trialTxt = t.trialPeriod?.present
    ? (t.trialPeriod?.duration || 'Période d’essai mentionnée')
    : 'Pas de période d’essai détectée'

  const leaveTxt = t.leavePolicy?.annualDays
    ? `${t.leavePolicy.annualDays} jours de congés`
    : 'Congés non précisés'

  const benefitsTxt = (t.benefits && t.benefits.length)
    ? `Avantages: ${t.benefits.join(', ')}`
    : 'Avantages non précisés'

  const highlights = [
    r.contractType ? `Type: ${r.contractType}` : undefined,
    r.startDate ? `Début: ${r.startDate}` : undefined,
    r.endDate ? `Fin: ${r.endDate}` : undefined,
    r.salaryGross != null ? `Salaire brut: ${moneyStr(r.salaryGross)}` : undefined,
    trialTxt,
    leaveTxt,
    benefitsTxt,
  ].filter(Boolean) as string[]

  return { status, title, summary, highlights }
}

function ContractGlobalBadge({ g }: { g: ContractGlobal }) {
  const color =
    g.status === 'ok' ? 'text-green-600 dark:text-green-400'
    : g.status === 'warning' ? 'text-amber-600 dark:text-amber-400'
    : 'text-red-600 dark:text-red-400'

  const icon =
    g.status === 'ok' ? '✓'
    : g.status === 'warning' ? '!' : '⚠'

  return (
    <div className="flex items-center space-x-3 mb-3">
      <span className="text-xl">{icon}</span>
      <span className={`${color} font-medium`}>{g.title}</span>
    </div>
  )
}

/* ─────────────────────────────
   Component
───────────────────────────── */

export default function ContractAnalysisResult({
  data,
  onClose,
}: { data: ContractResponse; onClose: () => void }) {
  const [activeTab, setActiveTab] =
    useState<'resume' | 'details' | 'anomalies' | 'conseils'>('resume')

  const a = data.analysis_contract
  const cg = computeContractGlobal(a)

  const tabs = [
    { id: 'resume', label: 'Résumé', icon: Eye },
    { id: 'details', label: 'Détails', icon: FileText },
    { id: 'anomalies', label: 'Anomalies', icon: AlertTriangle },
    { id: 'conseils', label: 'Recommandations', icon: TrendingUp },
  ] as const

  const money = (v?: Money) => (typeof v === 'number' ? `${v.toLocaleString()} MAD` : '—')

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-800 to-slate-900 p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">Analyse du Contrat de Travail</h2>
              <p className="opacity-90">{data.fileName}</p>
            </div>
            <div className="flex items-center space-x-2">
              <button className="p-2 hover:bg-white/20 rounded-lg transition-colors"><Download className="h-5 w-5" /></button>
              <button className="p-2 hover:bg-white/20 rounded-lg transition-colors"><Share2 className="h-5 w-5" /></button>
              <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition-colors">✕</button>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 dark:border-gray-700">
          <div className="flex">
            {tabs.map(t => {
              const Icon = t.icon
              const active = activeTab === t.id
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`flex-1 flex items-center justify-center space-x-2 py-4 px-6 font-medium transition-all duration-200 ${
                    active
                      ? 'text-purple-600 dark:text-purple-400 border-b-2 border-purple-600 dark:border-purple-400 bg-purple-50 dark:bg-purple-900/20'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{t.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          {activeTab === 'resume' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard label="Employeur" value={a.resume.employer || '—'} variant="blue" />
                <StatCard label="Employé" value={a.resume.employee || '—'} variant="fuchsia" />
                <StatCard label="Poste" value={a.resume.jobTitle || '—'} variant="violet" />
                <StatCard label="Type de contrat" value={a.resume.contractType || '—'} variant="indigo" />
                <StatCard label="Date de début" value={a.resume.startDate || '—'} variant="emerald" />
                <StatCard label="Date de fin" value={a.resume.endDate || '—'} variant="amber" />
                <StatCard label="Salaire brut" value={money(a.resume.salaryGross)} variant="teal" />
                <StatCard label="Salaire net" value={money(a.resume.salaryNet)} variant="indigo" />
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Résumé global</h3>
                <ContractGlobalBadge g={cg} />
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed">{cg.summary}</p>
                {cg.highlights.length > 0 && (
                  <ul className="mt-4 list-disc pl-5 text-gray-600 dark:text-gray-300 space-y-1">
                    {cg.highlights.map((h, i) => <li key={i}>{h}</li>)}
                  </ul>
                )}
              </div>
            </div>
          )}

          {activeTab === 'details' && (
            <div className="space-y-6">
              <Section title="Temps de travail" color="indigo">
                <KV label="Heures hebdomadaires" value={a.details.workingTime?.hoursPerWeek ? `${a.details.workingTime.hoursPerWeek} h` : '—'} />
                <KV label="Horaire" value={a.details.workingTime?.schedule || '—'} />
              </Section>

              <Section title="Période d'essai" color="amber">
                <KV label="Présence" value={a.details.trialPeriod?.present ? 'Oui' : 'Non'} />
                {a.details.trialPeriod?.present && <KV label="Durée" value={a.details.trialPeriod?.duration || '—'} />}
              </Section>

              <Section title="Rémunération" color="emerald">
                <KV label="Salaire de base" value={money(a.details.salaryBreakdown?.base ?? null)} />
                <KV label="Primes" value={money(a.details.salaryBreakdown?.bonuses ?? null)} />
                <KV label="Indemnités / Avantages" value={money(a.details.salaryBreakdown?.allowances ?? null)} />
                <KV label="Autres" value={money(a.details.salaryBreakdown?.other ?? null)} />
              </Section>

              <Section title="Congés" color="teal">
                <KV label="Congés annuels" value={a.details.leavePolicy?.annualDays ? `${a.details.leavePolicy.annualDays} jours` : '—'} />
                <KV label="Notes" value={a.details.leavePolicy?.notes || '—'} />
              </Section>

              <Section title="Clauses" color="violet">
                {(() => {
                  const normalized = (a.details.clauses ?? []).map(normalizeClause)
                  return normalized.length ? (
                    <div className="space-y-2">
                      {normalized.map((c, idx) => (
                        <KV key={idx} label={c.label} value={c.present ? 'Oui' : 'Non'}>
                          {c.detail && (
                            <span className="block text-xs text-gray-500 dark:text-gray-400 mt-1 whitespace-pre-wrap">
                              {c.detail}
                            </span>
                          )}
                        </KV>
                      ))}
                    </div>
                  ) : (
                    <div className="text-gray-500 dark:text-gray-400">Aucune clause spécifique trouvée.</div>
                  )
                })()}
              </Section>

              <Section title="Rupture & Droit applicable" color="red">
                <KV label="Préavis" value={a.details.termination?.notice || '—'} />
                <KV label="Motifs" value={a.details.termination?.causes?.join(', ') || '—'} />
                <KV label="Loi applicable" value={a.details.governingLaw || '—'} />
              </Section>
            </div>
          )}

          {activeTab === 'anomalies' && (
            <div className="space-y-4">
              {(a.anomalies || []).map((x, i) => {
                const warn = (x.type || '').toLowerCase() === 'warning' || x.impact === 'Moyen'
                return (
                  <div key={i} className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
                    <div className="flex items-start space-x-3">
                      {warn ? <AlertTriangle className="h-6 w-6 text-orange-500 mt-1" /> : <CheckCircle className="h-6 w-6 text-blue-500 mt-1" />}
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 dark:text-white">{x.title}</h3>
                        <p className="text-gray-600 dark:text-gray-300 mt-1">{x.description}</p>
                        <span className={`inline-block mt-2 px-2 py-1 rounded-full text-xs font-medium ${
                          x.impact === 'Moyen'
                            ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400'
                            : x.impact === 'Élevé'
                            ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                            : x.impact === 'Positif'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                        }`}>
                          Impact: {x.impact}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {activeTab === 'conseils' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Recommandations</h3>
                <div className="space-y-3">
                  {(a.recommandations || []).map((r, i) => (
                    <div key={i} className="flex items-start space-x-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                      <TrendingUp className="h-5 w-5" />
                      <p className="text-gray-700 dark:text-gray-300">{r}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ─────────────────────────────
   UI helpers
───────────────────────────── */

function Section({
  title,
  color = 'indigo',
  children,
}: {
  title: string
  color?: 'indigo' | 'emerald' | 'amber' | 'teal' | 'violet' | 'red'
  children: React.ReactNode
}) {
  const colorMap: Record<string, string> = {
    indigo: 'from-indigo-500 to-indigo-600',
    emerald: 'from-emerald-500 to-emerald-600',
    amber: 'from-amber-500 to-amber-600',
    teal: 'from-teal-500 to-teal-600',
    violet: 'from-violet-500 to-violet-600',
    red: 'from-red-500 to-red-600',
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className={`bg-gradient-to-r ${colorMap[color]} px-4 py-2`}>
        <h3 className="text-lg font-semibold text-white">{title}</h3>
      </div>
      <div className="p-6 space-y-3">{children}</div>
    </div>
  )
}

function KV({ label, value, children }: { label: string; value?: string; children?: React.ReactNode }) {
  return (
    <div className="flex justify-between items-start py-1 border-b border-gray-100 dark:border-gray-700 last:border-b-0">
      <span className="text-gray-600 dark:text-gray-300">{label}</span>
      <span className="font-semibold text-gray-900 dark:text-white text-right">
        {children ?? value ?? '—'}
      </span>
    </div>
  )
}
