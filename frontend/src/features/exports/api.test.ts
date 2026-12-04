import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import type { ExamResponse } from "@/features/exams/schemas"
import { normalizeApiError } from "@/lib/api-error"
import { server } from "@/test/server"

import { exportExamPdf } from "./api"

const exam: ExamResponse = {
  title: "Prova de Teste",
  questions: [
    {
      type: "multiple_choice",
      statement: "Qual é a resposta?",
      alternatives: {
        A: "A",
        B: "B",
        C: "C",
        D: "D",
        E: "E",
      },
      correct_answer: "A",
      explanation: "Explicação.",
      expected_answer: null,
      grading_criteria: null,
    },
  ],
}

describe("exportExamPdf", () => {
  it("solicita PDF de prova e extrai o nome do arquivo", async () => {
    const result = await exportExamPdf({ exam, mode: "exam" })

    expect(result.blob).toBeInstanceOf(Blob)
    expect(result.filename).toBe("prova-de-teste-prova.pdf")
  })

  it("solicita PDF de revisão com gabarito", async () => {
    const result = await exportExamPdf({ exam, mode: "review" })

    expect(result.filename).toBe("prova-de-teste-revisao.pdf")
  })

  it("normaliza erro JSON recebido como blob", async () => {
    server.use(
      http.post("*/exams/pdf/from-exam", () =>
        HttpResponse.json(
          { detail: "Falha ao gerar PDF." },
          { status: 422 },
        ),
      ),
    )

    try {
      await exportExamPdf({ exam, mode: "exam" })
      throw new Error("Era esperado um erro.")
    } catch (error) {
      expect(normalizeApiError(error).message).toBe("Falha ao gerar PDF.")
    }
  })
})
