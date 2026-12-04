import { z } from "zod"

import { examResponseSchema } from "@/features/exams/schemas"

export const pdfModeSchema = z.enum(["exam", "review"])

export type PdfMode = z.infer<typeof pdfModeSchema>

export const examPdfRequestSchema = z.object({
  exam: examResponseSchema,
  mode: pdfModeSchema,
})

export type ExamPdfRequest = z.infer<typeof examPdfRequestSchema>
