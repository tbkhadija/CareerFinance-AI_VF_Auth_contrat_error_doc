"use client"

import FileUploader from '../../components/BulletinPaie/FileUploader'
import { useState } from 'react'

import Layout from '../../components/Layout/Layout'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/UI/Card'
import Button from '../../components/UI/Button'

export default function BulletinPaiePage() {
  const [resultData, setResultData] = useState(null)
const [message, setMessage] = useState('')
const [uploading, setUploading] = useState(false)

const handleFileChange = async (file) => {
  console.log('Fichier sélectionné:', file.name) // Debug
  const formData = new FormData()
  formData.append('file', file)

  setUploading(true)

  try {
    const response = await fetch('http://localhost:8000/api/documents/upload', {
      method: 'POST',
      body: formData,
    })

    if (!response.ok) {
      throw new Error('Erreur lors de l’envoi du fichier')
    }

    const data = await response.json()
    setResultData(data)
    setMessage('Analyse terminée ✅')
  } catch (error) {
    setMessage('Erreur : ' + error.message)
  } finally {
    setUploading(false)
  }
}

  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <span className="text-6xl">📄</span>
          <h1 className="text-3xl font-bold text-gray-900 mb-2 mt-4">
            Analyse de Bulletin de Paie
          </h1>
          <p className="text-lg text-gray-600">
            Téléchargez votre bulletin de paie pour obtenir une analyse détaillée automatique
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card>
            <CardHeader>
              <CardTitle>Télécharger votre bulletin</CardTitle>
            </CardHeader>
            <CardContent>
              <FileUploader onFileSelect={handleFileChange} />

              {message && (
                <div className={`mt-4 p-3 rounded-md text-sm ${
                  message.includes('Erreur') ? 'bg-red-100 text-red-700' : 
                  message.includes('✅') ? 'bg-green-100 text-green-700' :
                  'bg-blue-100 text-blue-700'
                }`}>
                  {message}
                </div>
              )}

              <Button className="w-full mt-6" disabled={uploading}>
                {uploading ? 'Analyse en cours...' : 'Analyser mon bulletin'}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Résultats de l'analyse</CardTitle>
            </CardHeader>
            <CardContent>
              {resultData ? (
                <div className="space-y-4">
                  <div className="text-center py-4">
                    <span className="text-4xl mb-4 block">📊</span>
                    <p className="text-green-600 font-medium">Analyse terminée !</p>
                  </div>
                  
                  {resultData.analysis && (
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h4 className="font-semibold mb-3">Résumé financier</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>Salaire brut:</span>
                          <span className="font-medium">
                            {resultData.analysis.resume?.salaireBrut ? 
                              `${resultData.analysis.resume.salaireBrut} MAD` : 'N/A'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Salaire net:</span>
                          <span className="font-medium">
                            {resultData.analysis.resume?.salaireNet ? 
                              `${resultData.analysis.resume.salaireNet} MAD` : 'N/A'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Cotisations:</span>
                          <span className="font-medium">
                            {resultData.analysis.resume?.cotisations ? 
                              `${resultData.analysis.resume.cotisations} MAD` : 'N/A'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Impôts:</span>
                          <span className="font-medium">
                            {resultData.analysis.resume?.impots ? 
                              `${resultData.analysis.resume.impots} MAD` : 'N/A'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {resultData.analysis?.anomalies && resultData.analysis.anomalies.length > 0 && (
                    <div className="bg-red-50 p-4 rounded-lg">
                      <h4 className="font-semibold text-red-800 mb-2">⚠️ Anomalies détectées</h4>
                      <ul className="text-sm space-y-1">
                        {resultData.analysis.anomalies.map((anomaly, index) => (
                          <li key={index} className="text-red-700">
                            • {anomaly.title}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <span className="text-4xl mb-4 block">📊</span>
                  <p className="text-gray-500">
                    Aucune analyse disponible. Téléchargez un bulletin pour commencer.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  )
}
