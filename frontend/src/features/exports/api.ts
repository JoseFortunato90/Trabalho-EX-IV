import axios from "axios"

import { apiClient } from "@/lib/api-client"

import {
  type ExamPdfRequest,
  type PdfMode,
  examPdfRequestSchema,
} from "./schemas"

export interface ExportedPdf {
  blob: Blob
  filename: string
}

function slugify(value: string): string {
  return (
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase() || "prova"
  )
}

function buildFallbackFilename(title: string, mode: PdfMode): string {
  const suffix = mode === "review" ? "revisao" : "prova"

  return `${slugify(title)}-${suffix}.pdf`
}

function extractFilename(
  contentDisposition: string | undefined,
  fallback: string,
): string {
  if (!contentDisposition) {
    return fallback
  }

  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i)

  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1])
    } catch {
      return fallback
    }
  }

  const asciiMatch = contentDisposition.match(/filename="?([^";]+)"?/i)

  return asciiMatch?.[1] ?? fallback
}

async function parseBlobError(error: unknown): Promise<void> {
  if (!axios.isAxiosError(error) || !(error.response?.data instanceof Blob)) {
    return
  }

  try {
    const text = await error.response.data.text()
    error.response.data = JSON.parse(text)
  } catch {
    // Mantém o erro original quando o corpo não é um JSON válido.
  }
}

export async function exportExamPdf({
  exam,
  mode,
}: ExamPdfRequest): Promise<ExportedPdf> {
  const payload = examPdfRequestSchema.parse({ exam, mode })

  try {
    const response = await apiClient.post("/exams/pdf/from-exam", payload.exam, {
      params: {
        include_answer_key: payload.mode === "review",
      },
      responseType: "blob",
      timeout: 120_000,
    })

    return {
      blob: response.data as Blob,
      filename: extractFilename(
        response.headers["content-disposition"],
        buildFallbackFilename(payload.exam.title, payload.mode),
      ),
    }
  } catch (error) {
    await parseBlobError(error)
    throw error
  }
}

