import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { ExamResponse } from "@/features/exams/schemas"

import { PdfExportDialog } from "./pdf-export-dialog"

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

function renderDialog() {
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: { retry: 0 },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <PdfExportDialog exam={exam} />
    </QueryClientProvider>,
  )
}

describe("PdfExportDialog", () => {
  afterEach(() => {
    Reflect.deleteProperty(URL, "createObjectURL")
    Reflect.deleteProperty(URL, "revokeObjectURL")
    vi.restoreAllMocks()
  })

  it("gera o PDF no modo de revisão", async () => {
    const user = userEvent.setup()
    const createObjectURL = vi.fn(() => "blob:mock")
    const revokeObjectURL = vi.fn()
    const clickedAnchors: HTMLAnchorElement[] = []

    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      writable: true,
      value: createObjectURL,
    })
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      writable: true,
      value: revokeObjectURL,
    })
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
      function (this: HTMLAnchorElement) {
        clickedAnchors.push(this)
      },
    )

    renderDialog()

    await user.click(screen.getByRole("button", { name: /baixar pdf/i }))
    expect(await screen.findByRole("dialog")).toBeInTheDocument()

    await user.click(screen.getByText("Trabalho de revisão"))
    await user.click(screen.getByRole("button", { name: /gerar pdf/i }))

    await waitFor(() => {
      expect(createObjectURL).toHaveBeenCalled()
    })

    expect(clickedAnchors).toHaveLength(1)
    expect(clickedAnchors[0]?.download).toBe("prova-de-teste-revisao.pdf")
  })
})
