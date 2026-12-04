import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { describe, expect, it } from "vitest"

import type { Question } from "@/features/questions/schemas"

import { QuestionEditorList } from "./question-editor"

function multipleChoiceQuestion(statement = "Questão objetiva"): Question {
  return {
    type: "multiple_choice",
    statement,
    alternatives: {
      A: "Alternativa A",
      B: "Alternativa B",
      C: "Alternativa C",
      D: "Alternativa D",
      E: "Alternativa E",
    },
    correct_answer: "A",
    explanation: "Explicação",
    expected_answer: null,
    grading_criteria: null,
  }
}

function subjectiveQuestion(statement = "Questão subjetiva"): Question {
  return {
    type: "subjective",
    statement,
    alternatives: null,
    correct_answer: null,
    explanation: null,
    expected_answer: "Resposta esperada",
    grading_criteria: ["Critério 1"],
  }
}

function EditorHarness({ initialQuestions }: { initialQuestions: Question[] }) {
  const [questions, setQuestions] = useState(initialQuestions)

  return (
    <QuestionEditorList
      questions={questions}
      errors={{}}
      onChange={setQuestions}
    />
  )
}

describe("QuestionEditorList", () => {
  it("edita enunciado e alternativas", async () => {
    const user = userEvent.setup()

    render(<EditorHarness initialQuestions={[multipleChoiceQuestion()]} />)

    const statement = screen.getByLabelText("Enunciado")
    await user.clear(statement)
    await user.type(statement, "Novo enunciado")

    const alternativeB = screen.getByLabelText(
      "Alternativa B da questão 1",
    )
    await user.clear(alternativeB)
    await user.type(alternativeB, "Nova alternativa B")

    expect(statement).toHaveValue("Novo enunciado")
    expect(alternativeB).toHaveValue("Nova alternativa B")
  })

  it("remove e reordena questões", async () => {
    const user = userEvent.setup()

    render(
      <EditorHarness
        initialQuestions={[
          multipleChoiceQuestion("Questão A"),
          subjectiveQuestion("Questão B"),
        ]}
      />,
    )

    await user.click(
      screen.getByRole("button", { name: "Mover questão 2 para cima" }),
    )

    expect(
      screen.getAllByLabelText("Enunciado").map((field) =>
        (field as HTMLTextAreaElement).value,
      ),
    ).toEqual(["Questão B", "Questão A"])

    await user.click(
      screen.getByRole("button", { name: "Remover questão 2" }),
    )

    expect(screen.getAllByLabelText("Enunciado")).toHaveLength(1)
  })

  it("adiciona critérios em questão subjetiva", async () => {
    const user = userEvent.setup()

    render(<EditorHarness initialQuestions={[subjectiveQuestion()]} />)

    await user.click(
      screen.getByRole("button", { name: /adicionar critério/i }),
    )

    const criteria = screen.getAllByLabelText(/Critério .* da questão 1/)

    expect(criteria).toHaveLength(2)

    await user.type(criteria[1]!, "Novo critério")

    expect(criteria[1]).toHaveValue("Novo critério")
  })
})
