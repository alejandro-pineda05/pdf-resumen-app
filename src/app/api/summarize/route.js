import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { PDFParse } from 'pdf-parse'
import { GoogleGenAI } from '@google/genai'

export const runtime = 'nodejs'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
)

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })

export async function POST(request) {
  try {
    // 1. Verificar que el usuario está autenticado
    const authHeader = request.headers.get('authorization')
    const token = authHeader?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }

    const { data: userData, error: userError } = await supabase.auth.getUser(token)

    if (userError || !userData?.user) {
      return NextResponse.json({ error: 'Token inválido' }, { status: 401 })
    }

    // 2. Leer el PDF enviado
    const formData = await request.formData()
    const file = formData.get('file')

    if (!file) {
      return NextResponse.json({ error: 'No se ha enviado ningún archivo' }, { status: 400 })
    }

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // 3. Extraer el texto
    const parser = new PDFParse({ data: buffer })
    const pdfData = await parser.getText()
    const text = pdfData.text
    await parser.destroy()

    if (!text || text.trim().length === 0) {
      return NextResponse.json({ error: 'No se pudo extraer texto del PDF' }, { status: 400 })
    }

    const textoRecortado = text.slice(0, 30000) // margen de seguridad de tokens

    // 4. Pedir el resumen a Gemini
    const response = await ai.models.generateContent({
      model: 'gemini-flash-latest',
      contents: `Resume el siguiente texto de forma clara y concisa, en español, destacando las ideas principales:\n\n${textoRecortado}`,
    })

    return NextResponse.json({ resumen: response.text })

  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Error procesando el PDF: ' + err.message }, { status: 500 })
  }
}