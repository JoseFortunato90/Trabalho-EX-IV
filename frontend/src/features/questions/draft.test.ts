import { describe, expect, it } from "vitest"

import type { ExamResponse } from "@/features/exams/schemas"
import type { Question } from "@/features/questions/schemas"

import {
  cloneExam,
  moveQuestion,
  normalizeExam,
  normalizeQuestion,
  removeQuestionAt,
  updateQuestionAt,
  validateExam,
  validateQuestions,
} from "./draft"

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
    grading_criteria: ["Critério 1", "Critério 2"],
  }
}

function buildExam(): ExamResponse {
  return {
    title: "Prova de teste",
    questions: [multipleChoiceQuestion(), subjectiveQuestion()],
  }
}

describe("question draft helpers", () => {
  it("atualiza uma questão sem mutar a lista original", () => {
    const questions = [multipleChoiceQuestion()]
    const updated = updateQuestionAt(questions, 0, {
      ...questions[0],
      statement: "Novo enunciado",
    })

    expect(updated[0]?.statement).toBe("Novo enunciado")
    expect(questions[0]?.statement).toBe("Questão objetiva")
  })

  it("remove uma questão pelo índice", () => {
    const questions = [multipleChoiceQuestion("A"), subjectiveQuestion("B")]

    expect(removeQuestionAt(questions, 0).map((question) => question.statement))
      .toEqual(["B"])
  })

  it("reordena questões respeitando os limites", () => {
    const questions = [multipleChoiceQuestion("A"), subjectiveQuestion("B")]

    expect(moveQuestion(questions, 0, 1).map((question) => question.statement))
      .toEqual(["B", "A"])
    expect(moveQuestion(questions, 0, -1)).toBe(questions)
    expect(moveQuestion(questions, 1, 1)).toBe(questions)
  })

  it("normaliza textos e alternativas", () => {
    const question = normalizeQuestion({
      ...multipleChoiceQuestion("  Enunciado  "),
      alternatives: {
        A: "  A  ",
        B: "  B  ",
        C: "  C  ",
        D: "  D  ",
        E: "  E  ",
      },
      correct_answer: " b ",
      explanation: "  Explicação  ",
    })

    expect(question.statement).toBe("Enunciado")
    expect(question.alternatives).toEqual({
      A: "A",
      B: "B",
      C: "C",
      D: "D",
      E: "E",
    })
    expect(question.correct_answer).toBe("B")
    expect(question.explanation).toBe("Explicação")
  })

  it("normaliza o título da prova", () => {
    expect(normalizeExam({ ...buildExam(), title: "  Prova  " }).title).toBe(
      "Prova",
    )
  })

  it("clona questões e alternativas de forma independente", () => {
    const exam = buildExam()
    const clonedExam = cloneExam(exam)

    clonedExam.questions[0]!.statement = "Alterado"
    clonedExam.questions[0]!.alternatives!.A = "Alterada"

    expect(exam.questions[0]?.statement).toBe("Questão objetiva")
    expect(exam.questions[0]?.alternatives?.A).toBe("Alternativa A")
  })
})

describe("draft validation", () => {
  it("considera um rascunho válido", () => {
    expect(validateQuestions(buildExam().questions).valid).toBe(true)
    expect(validateExam(buildExam()).valid).toBe(true)
  })

  it("rejeita alternativas vazias e resposta correta ausente", () => {
    const question = {
      ...multipleChoiceQuestion(),
      alternatives: {
        A: "",
        B: "B",
        C: "C",
        D: "D",
        E: "E",
      },
      correct_answer: null,
    }

    const result = validateQuestions([question])

    expect(result.valid).toBe(false)
    expect(result.questionErrors[0]).toContain(
      "A alternativa A não pode ficar vazia.",
    )
    expect(result.questionErrors[0]).toContain(
      "Selecione a resposta correta.",
    )
  })

  it("rejeita resposta esperada e critérios vazios", () => {
    const question = {
      ...subjectiveQuestion(),
      expected_answer: " ",
      grading_criteria: [""],
    }

    const result = validateQuestions([question])

    expect(result.valid).toBe(false)
    expect(result.questionErrors[0]).toContain(
      "A resposta esperada não pode ficar vazia.",
    )
    expect(result.questionErrors[0]).toContain(
      "Os critérios de correção não podem ficar vazios.",
    )
  })

  it("rejeita título inválido", () => {
    const result = validateExam({ ...buildExam(), title: "  " })

    expect(result.valid).toBe(false)
    expect(result.titleError).toBe("O título não pode ficar vazio.")
  })
})
