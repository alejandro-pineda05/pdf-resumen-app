'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function Home() {
  const [session, setSession] = useState(null)
  const [checking, setChecking] = useState(true)
  const [file, setFile] = useState(null)
  const [resumen, setResumen] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.push('/login')
      } else {
        setSession(session)
      }
      setChecking(false)
    })
  }, [router])

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!file) return

    setLoading(true)
    setError('')
    setResumen('')

    try {
      const formData = new FormData()
      formData.append('file', file)

      const res = await fetch('/api/summarize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        body: formData,
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Algo salió mal')
      } else {
        setResumen(data.resumen)
      }
    } catch (err) {
      setError('Error de conexión: ' + err.message)
    }

    setLoading(false)
  }

  if (checking) {
    return <div className="flex min-h-screen items-center justify-center">Cargando...</div>
  }

  if (!session) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-2xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Resumen de PDF con IA</h1>
          <button onClick={handleLogout} className="text-sm text-red-600">
            Cerrar sesión
          </button>
        </div>

        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow-md">
          <input
            type="file"
            accept="application/pdf"
            onChange={(e) => setFile(e.target.files[0])}
            className="mb-4"
          />
          <button
            type="submit"
            disabled={!file || loading}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:bg-gray-400"
          >
            {loading ? 'Generando resumen...' : 'Generar resumen'}
          </button>
        </form>

        {error && (
          <div className="mt-4 p-4 bg-red-50 text-red-700 rounded">{error}</div>
        )}

        {resumen && (
          <div className="mt-6 bg-white p-6 rounded-lg shadow-md">
            <h2 className="font-bold mb-2">Resumen:</h2>
            <p className="whitespace-pre-wrap">{resumen}</p>
          </div>
        )}
      </div>
    </div>
  )
}