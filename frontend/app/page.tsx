// app/page.tsx
'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import AuthWrapper from '../components/Auth/AuthWrapper'
import { getAuthToken } from '../utils/getAuthToken'


// Bulletin
import BulletinAnalysisResult from '../components/Results/BulletinAnalysisResult'
import type { BulletinResponse } from '../components/Results/BulletinAnalysisResult'

// Contrat
import ContractAnalysisResult, { type ContractResponse } from '../components/Results/ContractAnalysisResult'

// Salaire
import SalaryAnalysisResult, { type SalaryData } from '../components/Results/SalaryAnalysisResult'

// Coaching
import CareerCoachingResult from '../components/Results/CareerCoachingResult'

function ResultBanner({
  className = '',
  title,
  subtitle,
  bullets = [],
  onClick,
}: {
  className?: string
  title: string
  subtitle?: string
  bullets?: string[]
  onClick: () => void
}) {
  return (
    <div className={`bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 ${className}`}>
      <div className="flex items-center justify-between">
        <div>
          <div className="font-medium text-green-800 dark:text-green-400">{title}</div>
          {subtitle && (
            <div className="text-sm text-green-600 dark:text-green-500 mt-1">{subtitle}</div>
          )}
          {bullets?.length ? (
            <div className="text-xs text-green-500 dark:text-green-400 mt-1 space-y-0.5">
              {bullets.map((b, i) => (
                <div key={i}>• {b}</div>
              ))}
            </div>
          ) : null}
        </div>

        <button
          onClick={onClick}
          className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors"
        >
          Voir résultats
        </button>
      </div>
    </div>
  )
}

function HomeContent() {
  const [careerUploading, setCareerUploading] = useState(false)
  const [careerStatusMessage, setCareerStatusMessage] = useState('')
  const [careerData, setCareerData] = useState<any>(null)

  const [uploading, setUploading] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')

  // Inputs fichiers
  const fileInputRef = useRef<HTMLInputElement>(null)            // bulletin
  const contractFileInputRef = useRef<HTMLInputElement>(null)    // contrat

  // États résultats + modals
  const [resultData, setResultData] = useState<SalaryData | null>(null)
  const [activeTab, setActiveTab] = useState<'bulletin-paie' | 'analyse-salariale' | 'coaching-carriere'>('bulletin-paie')
  const router = useRouter()

  const [salaryAnalyzing, setSalaryAnalyzing] = useState(false)

  const [showBulletinResult, setShowBulletinResult] = useState(false)
  const [showContractResult, setShowContractResult] = useState(false)
  const [showSalaryResult, setShowSalaryResult] = useState(false)
  const [showCareerResult, setShowCareerResult] = useState(false)

  const [bulletinData, setBulletinData] = useState<BulletinResponse | null>(null)
  const [contractData, setContractData] = useState<ContractResponse | null>(null)

  // Formulaires
  const [salaryFormData, setSalaryFormData] = useState({
    poste: '',
    experience: '',
    localisation: '',
    salaireActuel: 0,
  })

  const [careerFormData, setCareerFormData] = useState({
    objectif: '',
    competences: '',
    secteur: '',
  })

  const clearField = (field: string) => {
    setCareerFormData({ ...careerFormData, [field]: '' })
  }

  // -------- Helpers --------
  const parseExperienceYears = (label: string): number => {
    const s = (label || '').toLowerCase().replace(/\s/g, '')
    if (s.includes('0-2')) return 1
    if (s.includes('2-5') || s.includes('3-5')) return 3
    if (s.includes('5-10')) return 6
    if (s.includes('10') || s.includes('10+')) return 10
    const n = parseInt(label as any, 10)
    return Number.isFinite(n) ? n : 0
  }

  // Helper pour taux de déduction
  const calculateDeductionRate = (salaireBrut: number, salaireNet: number): number => {
    if (salaireBrut <= 0) return 0
    return Math.round(((salaireBrut - salaireNet) / salaireBrut) * 100 * 100) / 100
  }

  // ====== Upload bulletin (avec Authorization) ======
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 10 * 1024 * 1024) {
      setStatusMessage('❌ Erreur : Fichier trop volumineux (max 10MB)')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    const formData = new FormData()
    formData.append('file', file)

    setUploading(true)
    setStatusMessage('📄 Upload du fichier en cours...')
    setBulletinData(null)
    setShowBulletinResult(false)

    try {
      const token = await getAuthToken()
      if (!token) {
        setStatusMessage('❌ Erreur : session expirée. Reconnectez-vous.')
        return
      }

      const response = await fetch('http://localhost:8000/api/documents/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }, // <<< IMPORTANT
        body: formData,
      })

if (!response.ok) {
  if (response.status === 401) {
    try {
      const errorData = await response.json()
      const detail = errorData.detail

      if (detail === 'session_expired') {
        setStatusMessage('❌ Session expirée. Veuillez vous reconnecter.')
        // Optionnel: déclencher une déconnexion automatique
        // await supabase.auth.signOut()
        return
      } else if (detail === 'token_invalid') {
        setStatusMessage('❌ Token invalide. Veuillez vous reconnecter.')
        return
      }
    } catch (e) {
      // Erreur 401 générique
      setStatusMessage('❌ Erreur d\'authentification. Reconnectez-vous.')
      return
    }
  }
  // Autres erreurs...
  let msg = `Erreur ${response.status}`
  try {
    const j = await response.json()
    if (j?.detail) msg += ` : ${j.detail}`
  } catch {}
  throw new Error(msg)
}

      setStatusMessage('🔍 Analyse du contenu...')
      const data = await response.json()

      const bulletinResponse: BulletinResponse = {
        fileName: data.fileName || file.name,
        analysis: {
          resume: {
            salaireBrut: data.resume?.salaireBrut || data.analysis?.resume?.salaireBrut || 0,
            salaireNet:  data.resume?.salaireNet  || data.analysis?.resume?.salaireNet  || 0,
            cotisations: data.resume?.cotisations || data.analysis?.resume?.cotisations || 0,
            impots:      data.resume?.impots      || data.analysis?.resume?.impots      || 0,
          },
          details: {
            salaireBase: data.details?.salaireBase || data.analysis?.details?.salaireBase || 0,
            primes:      data.details?.primes      || data.analysis?.details?.primes      || [],
            heuresSupp:  data.details?.heuresSupp  || data.analysis?.details?.heuresSupp  || [],
            cotisations: data.details?.cotisations || data.analysis?.details?.cotisations || [],
            impots:      data.details?.impots      || data.analysis?.details?.impots      || [],
            netAPayer:
              data.details?.netAPayer ||
              data.analysis?.details?.netAPayer ||
              data.resume?.salaireNet ||
              data.analysis?.resume?.salaireNet ||
              0,
          },
          anomalies:       data.anomalies       || data.analysis?.anomalies       || [],
          recommandations: data.recommandations || data.analysis?.recommandations || [
            'Document analysé avec succès',
            'Données extraites automatiquement',
          ],
        },
        analysis_global: {
          status: data.analysis_global?.status || 'ok',
          title:  data.analysis_global?.title  || 'Analyse terminée',
          deductionRate:
            data.analysis_global?.deductionRate ||
            calculateDeductionRate(
              data.resume?.salaireBrut || data.analysis?.resume?.salaireBrut || 0,
              data.resume?.salaireNet  || data.analysis?.resume?.salaireNet  || 0
            ),
          summary:
            data.analysis_global?.summary ||
            `Document "${file.name}" analysé. Salaire brut détecté: ${(data.resume?.salaireBrut || data.analysis?.resume?.salaireBrut || 0).toLocaleString()} MAD.`,
          highlights:
            data.analysis_global?.highlights || [
              `Salaire brut: ${(data.resume?.salaireBrut || data.analysis?.resume?.salaireBrut || 0).toLocaleString()} MAD`,
              `Salaire net: ${(data.resume?.salaireNet  || data.analysis?.resume?.salaireNet  || 0).toLocaleString()} MAD`,
            ],
        },
      }

      setBulletinData(bulletinResponse)
      setStatusMessage('✅ Analyse terminée avec succès!')
      setTimeout(() => setShowBulletinResult(true), 800)
    } catch (err: any) {
      setStatusMessage(`❌ Erreur: ${err.message}`)
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  // ====== Upload contrat (avec Authorization) ======
  const handleContractFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 10 * 1024 * 1024) {
      setStatusMessage('❌ Erreur : Fichier trop volumineux (max 10MB)')
      if (contractFileInputRef.current) contractFileInputRef.current.value = ''
      return
    }

    const formData = new FormData()
    formData.append('file', file)
    formData.append('doc_type', 'contract')

    setUploading(true)
    setStatusMessage('📄 Upload du contrat en cours...')
    setContractData(null)
    setShowContractResult(false)

    try {
      const token = await getAuthToken()
      if (!token) {
        setStatusMessage('❌ Erreur : session expirée. Reconnectez-vous.')
        return
      }

      const response = await fetch('http://localhost:8000/api/documents/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }, // <<< IMPORTANT
        body: formData,
      })

      if (!response.ok) {
  if (response.status === 401) {
    try {
      const errorData = await response.json()
      const detail = errorData.detail

      if (detail === 'session_expired') {
        setStatusMessage('❌ Session expirée. Veuillez vous reconnecter.')
        // Optionnel: déclencher une déconnexion automatique
        // await supabase.auth.signOut()
        return
      } else if (detail === 'token_invalid') {
        setStatusMessage('❌ Token invalide. Veuillez vous reconnecter.')
        return
      }
    } catch (e) {
      // Erreur 401 générique
      setStatusMessage('❌ Erreur d\'authentification. Reconnectez-vous.')
      return
    }
  }
  // Autres erreurs...
  let msg = `Erreur ${response.status}`
  try {
    const j = await response.json()
    if (j?.detail) msg += ` : ${j.detail}`
  } catch {}
  throw new Error(msg)
}
      setStatusMessage('🔍 Analyse du contrat...')
      const data = await response.json()

      const contractResponse: ContractResponse = {
        fileName: data.fileName || file.name,
        analysis_contract:
          data.analysis_contract ||
          data.analysis?.contract ||
          data.contract ||
          null,
      }

      setContractData(contractResponse)
      setStatusMessage('✅ Analyse du contrat terminée !')
      setTimeout(() => setShowContractResult(true), 600)
    } catch (err: any) {
      setStatusMessage(`❌ Erreur: ${err.message}`)
    } finally {
      setUploading(false)
      if (contractFileInputRef.current) contractFileInputRef.current.value = ''
    }
  }

  // ====== Démo locale bulletin (facultatif) ======
  const handleBulletinAnalysis = () => {
    const mockBulletinData: BulletinResponse = {
      fileName: 'bulletin_juillet_2025_demo.pdf',
      analysis: {
        resume: { salaireBrut: 25000, salaireNet: 18500, cotisations: 4500, impots: 2000 },
        details: {
          salaireBase: 20000,
          primes: [
            { libelle: 'Congés payés', montant: 1000 },
            { libelle: 'Prime de rendement', montant: 2000 },
          ],
          heuresSupp: [{ libelle: 'Heures nuit', montant: 1500 }],
          cotisations: [
            { libelle: 'CNSS', montant: 1500, type: 'patronale' },
            { libelle: 'AMO', montant: 1200, type: 'patronale' },
            { libelle: 'Retraite Complémentaire', montant: 1000, type: 'salariale' },
            { libelle: 'Assurance Chômage', montant: 800, type: 'salariale' },
          ],
          impots: [{ libelle: 'IR', montant: 2000 }],
          netAPayer: 18500,
        },
        anomalies: [
          { type: 'warning', title: 'Cotisation élevée', description: 'La cotisation retraite semble plus élevée que la moyenne.', impact: 'Moyen' },
        ],
        recommandations: [
          'Vérifiez votre taux de cotisation retraite complémentaire.',
          "Discutez avec l'employeur des options d'optimisation fiscale disponibles.",
          "Considérez les avantages en nature pour réduire l'imposition.",
        ],
      },
      analysis_global: {
        status: 'ok',
        title: 'Bulletin conforme - Mode Démo',
        deductionRate: 22.0,
        summary: 'Votre bulletin présente un taux de prélèvement de 22.0%. Les résultats semblent conformes aux standards marocains.',
        highlights: ['Salaire brut: 25,000 MAD', 'Salaire net: 18,500 MAD', 'Taux de prélèvement: 22.0%'],
      },
    }

    setBulletinData(mockBulletinData)
    setStatusMessage('✅ Analyse démo terminée!')
    setShowBulletinResult(true)
  }

  // ====== Analyse salariale ======
  const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? 'http://localhost:8000'

  const handleSalaryAnalysis = async () => {
    try {
      setSalaryAnalyzing(true)
      setShowSalaryResult(false)

      const experienceYears = parseExperienceYears(salaryFormData.experience)
      const payload = {
        jobTitle: salaryFormData.poste,
        location: salaryFormData.localisation,
        experienceYears,
        currentSalary: Number(salaryFormData.salaireActuel || 0),
      }

      const res = await fetch(`${API_BASE}/api/salary-enhanced/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const errText = await res.text()
        throw new Error(errText || `Request failed with status ${res.status}`)
      }

      const data: SalaryData = await res.json()
      setResultData(data)
      setShowSalaryResult(true)
    } catch (err: any) {
      console.error('Erreur analyse salariale :', err?.message || err)
    } finally {
      setSalaryAnalyzing(false)
    }
  }

  // ====== Coaching carrière ======
  const handleCareerCoaching = async () => {
    setCareerUploading(true)
    setCareerStatusMessage('🔍 Vérification du système LinkedIn...')

    try {
      let endpoint = 'http://localhost:8000/api/supabase-career/coaching'
      let useRAG = true
      let ragProfilesCount = 0

      try {
        const ragStatusResponse = await fetch('http://localhost:8000/api/supabase-career/status')
        if (ragStatusResponse.ok) {
          const ragStatus = await ragStatusResponse.json()

          if (ragStatus.isInitialized && ragStatus.profilesCount > 0) {
            useRAG = true
            ragProfilesCount = ragStatus.profilesCount
            setCareerStatusMessage(`✨ Analyse enrichie avec ${ragProfilesCount} profils LinkedIn...`)
          } else {
            useRAG = false
            setCareerStatusMessage("📊 Analyse classique (RAG LinkedIn en cours d'initialisation)...")
          }
        } else {
          useRAG = false
          setCareerStatusMessage('📊 Analyse classique (RAG LinkedIn non disponible)...')
        }
      } catch {
        useRAG = false
        setCareerStatusMessage('📊 Analyse classique...')
      }

      const requestBody = {
        user_id: 1,
        goal: careerFormData.objectif || 'Évoluer vers un poste de management',
        skills: careerFormData.competences
          ? careerFormData.competences.split(',').map((c) => c.trim())
          : ['JavaScript', 'React', 'Node.js'],
        sector: careerFormData.secteur || 'Technologie',
        useRAG: useRAG,
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      })

      const result = await response.json()

      if (!response.ok) {
        setCareerStatusMessage('Erreur : ' + (result.detail || 'Erreur inconnue'))
        return
      }

      if (result.success && result.data) {
        setCareerData(result.data)
      } else {
        setCareerData(result)
      }

      setShowCareerResult(true)

      setCareerStatusMessage(
        useRAG
          ? `🎉 Analyse terminée avec insights LinkedIn (${ragProfilesCount} profils analysés) !`
          : '✅ Analyse terminée !'
      )
    } catch (error) {
      setCareerStatusMessage('Erreur : ' + (error instanceof Error ? error.message : String(error)))
    } finally {
      setCareerUploading(false)
    }
  }

  const tabs = [
    { id: 'bulletin-paie', label: 'Bulletin de Paie / contrat' },
    { id: 'analyse-salariale', label: 'Analyse Salariale' },
    { id: 'coaching-carriere', label: 'Coaching Carrière' },
  ] as const

  const renderTabContent = () => {
    switch (activeTab) {
      case 'bulletin-paie':
        return (
          <div className="space-y-6">
            {/* Encart d’information */}
            <div className="relative border-2 border-dashed border-blue-300 rounded-xl p-6 text-center bg-gradient-to-br from-blue-50 to-indigo-50">
              <div className="relative">
                <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                    />
                  </svg>
                </div>
                <div className="text-blue-600 text-lg font-semibold mb-2">
                  Déposez votre bulletin de paie ou contrat ici
                </div>
                <div className="text-gray-500 text-sm">
                  Formats acceptés : PDF, JPG, PNG • Taille max : 10MB
                </div>
                <div className="mt-2 text-xs text-gray-500">
                  Choisissez ci-dessous le type d’analyse à lancer
                </div>
              </div>
            </div>

            {/* Inputs cachés */}
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
            />
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              ref={contractFileInputRef}
              onChange={handleContractFileChange}
              className="hidden"
            />

            {/* Deux boutons */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="w-full bg-gradient-to-r from-purple-500 to-cyan-400 text-white py-3 rounded-xl font-semibold hover:shadow-xl hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {uploading ? 'Analyse en cours...' : 'Analyser mon bulletin de paie'}
              </button>

              <button
                onClick={() => contractFileInputRef.current?.click()}
                disabled={uploading}
                className="w-full bg-gradient-to-r from-indigo-500 to-blue-400 text-white py-3 rounded-xl font-semibold hover:shadow-xl hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {uploading ? 'Analyse en cours...' : 'Analyser mon contrat de travail'}
              </button>
            </div>

            {statusMessage && (
              <div
                className={`text-center text-sm p-3 rounded-lg ${
                  statusMessage.includes('Erreur')
                    ? 'bg-red-100 text-red-700 border border-red-200'
                    : statusMessage.includes('✅')
                    ? 'bg-green-100 text-green-700 border border-green-200'
                    : 'bg-blue-100 text-blue-700 border border-blue-200'
                }`}
              >
                {statusMessage}
              </div>
            )}

            {/* Bandeaux de résultats en attente d’ouverture du modal */}
            {bulletinData && !showBulletinResult && (
              <ResultBanner
                title={`📄 ${bulletinData.fileName}`}
                subtitle="Analyse terminée – Cliquez pour voir les résultats"
                bullets={[
                  `Salaire brut: ${(bulletinData.analysis?.resume?.salaireBrut ?? 0).toLocaleString()} MAD`,
                  `Salaire net: ${(bulletinData.analysis?.resume?.salaireNet ?? 0).toLocaleString()} MAD`,
                ]}
                onClick={() => setShowBulletinResult(true)}
              />
            )}

            {contractData && !showContractResult && (
              <ResultBanner
                title={`📃 ${contractData.fileName ?? 'Contrat analysé'}`}
                subtitle="Analyse terminée – Cliquez pour voir les résultats"
                bullets={[
                  contractData.analysis_contract?.resume?.contractType
                    ? `Type: ${contractData.analysis_contract.resume.contractType}` : undefined,
                  contractData.analysis_contract?.resume?.jobTitle
                    ? `Poste: ${contractData.analysis_contract.resume.jobTitle}` : undefined,
                  typeof contractData.analysis_contract?.resume?.salaryGross === 'number'
                    ? `Salaire brut: ${contractData.analysis_contract.resume.salaryGross} MAD` : undefined,
                ].filter(Boolean) as string[]}
                onClick={() => setShowContractResult(true)}
              />
            )}

            {resultData && !showSalaryResult && (
              <ResultBanner
                title="📈 Analyse salariale prête"
                subtitle="Analyse terminée – Cliquez pour voir les résultats"
                bullets={(() => {
                  const d: any = resultData
                  const jobTitle = d?.query?.jobTitle ?? d?.jobTitle ?? d?.input?.jobTitle
                  const location = d?.query?.location ?? d?.location ?? d?.input?.location
                  const median = d?.summary?.median ?? d?.median ?? d?.stats?.median
                  const marketLabel = d?.summary?.marketLabel ?? d?.marketLabel ?? d?.summary?.market
                  return [
                    jobTitle ? `Poste: ${jobTitle}` : undefined,
                    location ? `Lieu: ${location}` : undefined,
                    typeof median === 'number' ? `Médiane: ${Math.round(median).toLocaleString()} MAD` : undefined,
                    marketLabel ? `Marché: ${marketLabel}` : undefined,
                  ].filter(Boolean) as string[]
                })()}
                onClick={() => setShowSalaryResult(true)}
              />
            )}

            {careerData && !showCareerResult && (
              <ResultBanner
                title="🎯 Plan de carrière généré"
                subtitle="Analyse terminée – Cliquez pour voir les résultats"
                bullets={[
                  careerData?.title || careerData?.plan?.title || undefined,
                  careerData?.meta?.sector ? `Secteur: ${careerData.meta.sector}` : undefined,
                  Array.isArray(careerData?.meta?.skills) && careerData.meta.skills.length
                    ? `Compétences: ${careerData.meta.skills.slice(0, 3).join(', ')}`
                    : undefined,
                ].filter(Boolean) as string[]}
                onClick={() => setShowCareerResult(true)}
              />
            )}
          </div>
        )

      case 'analyse-salariale':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-2 flex items-center space-x-2">
                  <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                  <span>Intitulé du poste</span>
                </label>
                <input
                  type="text"
                  placeholder="Ex : Développeur Full-Stack"
                  value={salaryFormData.poste}
                  onChange={(e) => setSalaryFormData({ ...salaryFormData, poste: e.target.value })}
                  className="w-full p-3 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/70 dark:bg-gray-700/70 backdrop-blur-sm transition-all duration-200 hover:shadow-md text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-2 flex items-center space-x-2">
                  <div className="w-2 h-2 bg-cyan-400 rounded-full"></div>
                  <span>Années d'expérience</span>
                </label>
                <select
                  value={salaryFormData.experience}
                  onChange={(e) => setSalaryFormData({ ...salaryFormData, experience: e.target.value })}
                  className="w-full p-3 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/70 dark:bg-gray-700/70 backdrop-blur-sm transition-all duration-200 hover:shadow-md text-gray-900 dark:text-white"
                >
                  <option>Sélectionnez</option>
                  <option>0-2 ans</option>
                  <option>2-5 ans</option>
                  <option>5-10 ans</option>
                  <option>10+ ans</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-2 flex items-center space-x-2">
                  <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                  <span>Localisation</span>
                </label>
                <input
                  type="text"
                  placeholder="Ex : Casablanca, Rabat, Tanger..."
                  value={salaryFormData.localisation}
                  onChange={(e) => setSalaryFormData({ ...salaryFormData, localisation: e.target.value })}
                  className="w-full p-3 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/70 dark:bg-gray-700/70 backdrop-blur-sm transition-all duration-200 hover:shadow-md text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-2 flex items-center space-x-2">
                  <div className="w-2 h-2 bg-cyan-400 rounded-full"></div>
                  <span>Salaire actuel (MAD/mois)</span>
                </label>
                <input
                  type="number"
                  placeholder="Ex : 15 000"
                  value={salaryFormData.salaireActuel || ''}
                  onChange={(e) =>
                    setSalaryFormData({
                      ...salaryFormData,
                      salaireActuel: parseInt(e.target.value) || 0,
                    })
                  }
                  className="w-full p-3 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/70 dark:bg-gray-700/70 backdrop-blur-sm transition-all durée-200 hover:shadow-md text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                />
              </div>
            </div>

            <button
              onClick={handleSalaryAnalysis}
              disabled={salaryAnalyzing}
              className="w-full bg-gradient-to-r from-purple-500 to-cyan-400 text-white py-3 rounded-xl font-semibold hover:shadow-xl hover:shadow-purple-500/25 hover:scale-105 transition-all duration-300 transform disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {salaryAnalyzing ? (
                <span className="flex items-center justify-center space-x-3">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Analyse en cours...</span>
                </span>
              ) : (
                <span className="flex items-center justify-center space-x-3">
                  <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                  <span>Analyser mon positionnement</span>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </span>
              )}
            </button>
          </div>
        )

      case 'coaching-carriere':
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-2 flex items-center space-x-2">
                <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                <span>Objectif professionnel</span>
              </label>
              <textarea
                placeholder="Décrivez votre objectif de carrière..."
                rows={3}
                value={careerFormData.objectif}
                onChange={(e) => setCareerFormData({ ...careerFormData, objectif: e.target.value })}
                className="w-full p-3 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/70 dark:bg-gray-700/70 backdrop-blur-sm transition-all duration-200 hover:shadow-md resize-none text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-2 flex items-center space-x-2">
                <div className="w-2 h-2 bg-cyan-400 rounded-full"></div>
                <span>Compétences clés actuelles</span>
              </label>
              <input
                type="text"
                placeholder="Ex : JavaScript, Python, React..."
                value={careerFormData.competences}
                onChange={(e) =>
                  setCareerFormData({ ...careerFormData, competences: e.target.value })
                }
                className="w-full p-3 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/70 dark:bg-gray-700/70 backdrop-blur-sm transition-all duration-200 hover:shadow-md text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-2 flex items-center space-x-2">
                <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                <span>Secteur d'activité</span>
              </label>
              <select
                value={careerFormData.secteur}
                onChange={(e) => setCareerFormData({ ...careerFormData, secteur: e.target.value })}
                className="w-full p-3 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/70 dark:bg-gray-700/70 backdrop-blur-sm transition-all duration-200 hover:shadow-md text-gray-900 dark:text-white"
              >
                <option>Sélectionnez...</option>
                <option>Technologie</option>
                <option>Finance</option>
                <option>Santé</option>
                <option>Éducation</option>
                <option>Commerce</option>
              </select>
            </div>

            <button
              onClick={handleCareerCoaching}
              disabled={careerUploading}
              className="w-full bg-gradient-to-r from-purple-500 to-cyan-400 text-white py-3 rounded-xl font-semibold hover:shadow-xl hover:shadow-purple-500/25 hover:scale-105 transition-all duration-300 transform disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {careerUploading ? (
                <span className="flex items-center justify-center space-x-2">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Analyse en cours...</span>
                </span>
              ) : (
                <span className="flex items-center justify-center space-x-2">
                  <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                  <span>Générer mon plan de carrière</span>
                </span>
              )}
            </button>

            {careerStatusMessage && (
              <div className="text-center text-sm text-gray-600 dark:text-gray-400 mt-2 p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                {careerStatusMessage}
              </div>
            )}
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 pt-6 pb-6 px-6 transition-colors durée-300">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-r from-purple-500 to-cyan-400 rounded-2xl mb-6 shadow-lg">
            <span className="text-white font-bold text-2xl">CF</span>
          </div>
          <h1 className="text-5xl font-bold bg-gradient-to-r from-gray-900 via-purple-900 to-gray-900 dark:from-white dark:via-purple-300 dark:to-white bg-clip-text text-transparent mb-4">
            CareerFinance AI
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto leading-relaxed">
            Votre assistant intelligent pour optimiser votre carrière et comprendre vos finances
          </p>
          <div className="mt-6 flex flex-col items-center space-y-4">
            <div className="flex space-x-2">
              <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
              <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse delay-75"></div>
              <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse delay-150"></div>
            </div>
          </div>
        </div>

        <div className="max-w-4xl mx-auto">
          {/* Tabs */}
          <div className="flex space-x-2 mb-6 bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm p-2 rounded-xl shadow-lg border border-white/20 dark:border-gray-700/20">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 py-4 px-6 rounded-xl font-medium transition-all duration-300 transform hover:scale-105 ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-purple-500 to-cyan-400 text-white shadow-xl shadow-purple-500/25'
                    : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-gray-700/50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-xl p-6 shadow-xl border border-white/20 dark:border-gray-700/20">
            {renderTabContent()}
          </div>
        </div>
      </div>

      {/* Modals */}
      {showBulletinResult && bulletinData && (
        <BulletinAnalysisResult
          data={bulletinData}
          onClose={() => setShowBulletinResult(false)}
        />
      )}

      {showContractResult && contractData && (
        <ContractAnalysisResult
          data={contractData}
          onClose={() => setShowContractResult(false)}
        />
      )}

      {showSalaryResult && resultData && (
        <SalaryAnalysisResult
          data={resultData}
          onClose={() => setShowSalaryResult(false)}
        />
      )}

      {showCareerResult && careerData && (
        <CareerCoachingResult
          data={careerData}
          onClose={() => setShowCareerResult(false)}
        />
      )}
    </div>
  )
}

export default function Home() {
  return (
    <AuthWrapper>
      <HomeContent />
    </AuthWrapper>
  )
}
