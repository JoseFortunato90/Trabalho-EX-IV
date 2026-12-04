import type { ExamResponse } from "@/features/exams/schemas"
import { type Question, questionSchema } from "@/features/questions/schemas"

export const ALTERNATIVE_LETTERS = ["A", "B", "C", "D", "E"] as const

export interface QuestionsValidationResult {
  valid: boolean
  questionErrors: Record<number, string[]>
  generalErrors: string[]
}

export interface ExamValidationResult extends QuestionsValidationResult {
  titleError: string | null
}

export function cloneQuestion(question: Question): Question {
  return {
    ...question,
    alternatives: question.alternatives
      ? { ...question.alternatives }
      : question.alternatives,
    grading_criteria: question.grading_criteria
      ? [...question.grading_criteria]
      : question.grading_criteria,
  }
}

export function cloneQuestions(questions: Question[]): Question[] {
  return questions.map(cloneQuestion)
}

export function cloneExam(exam: ExamResponse): ExamResponse {
  return {
    ...exam,
    questions: cloneQuestions(exam.questions),
  }
}

export function updateQuestionAt(
  questions: Question[],
  index: number,
  question: Question,
): Question[] {
  return questions.map((currentQuestion, currentIndex) =>
    currentIndex === index ? question : currentQuestion,
  )
}

export function removeQuestionAt(
  questions: Question[],
  index: number,
): Question[] {
  return questions.filter((_, currentIndex) => currentIndex !== index)
}

export function moveQuestion(
  questions: Question[],
  index: number,
  offset: -1 | 1,
): Question[] {
  const targetIndex = index + offset

  if (targetIndex < 0 || targetIndex >= questions.length) {
    return questions
  }

  const reorderedQuestions = [...questions]
  const [movedQuestion] = reorderedQuestions.splice(index, 1)

  if (!movedQuestion) {
    return questions
  }

  reorderedQuestions.splice(targetIndex, 0, movedQuestion)

  return reorderedQuestions
}

export function normalizeQuestion(question: Question): Question {
  const statement = question.statement.trim()

  if (question.type === "multiple_choice") {
    const alternatives = Object.fromEntries(
      ALTERNATIVE_LETTERS.map((letter) => [
        letter,
        (question.alternatives?.[letter] ?? "").trim(),
      ]),
    )

    return {
      ...question,
      statement,
      alternatives,
      correct_answer: question.correct_answer?.trim().toUpperCase() || null,
      explanation: question.explanation?.trim() || null,
      expected_answer: null,
      grading_criteria: null,
    }
  }

  return {
    ...question,
    statement,
    alternatives: null,
    correct_answer: null,
    explanation: null,
    expected_answer: question.expected_answer?.trim() || null,
    grading_criteria: (question.grading_criteria ?? []).map((criterion) =>
      criterion.trim(),
    ),
  }
}

export function normalizeQuestions(questions: Question[]): Question[] {
  return questions.map(normalizeQuestion)
}

export function normalizeExam(exam: ExamResponse): ExamResponse {
  return {
    ...exam,
    title: exam.title.trim(),
    questions: normalizeQuestions(exam.questions),
  }
}

function collectQuestionErrors(question: Question): string[] {
  const errors = new Set<string>()
  const parsedQuestion = questionSchema.safeParse(question)

  if (!parsedQuestion.success) {
    for (const issue of parsedQuestion.error.issues) {
      errors.add(issue.message)
    }
  }

  if (!question.statement.trim()) {
    errors.add("O enunciado não pode ficar vazio.")
  }

  if (question.type === "multiple_choice") {
    for (const letter of ALTERNATIVE_LETTERS) {
      if (!question.alternatives?.[letter]?.trim()) {
        errors.add(`A alternativa ${letter} não pode ficar vazia.`)
      }
    }

    if (!question.correct_answer) {
      errors.add("Selecione a resposta correta.")
    }

    return [...errors]
  }

  if (!question.expected_answer?.trim()) {
    errors.add("A resposta esperada não pode ficar vazia.")
  }

  const criteria = question.grading_criteria ?? []

  if (criteria.length === 0) {
    errors.add("Informe ao menos um critério de correção.")
  }

  if (criteria.some((criterion) => !criterion.trim())) {
    errors.add("Os critérios de correção não podem ficar vazios.")
  }

  return [...errors]
}

export function validateQuestions(
  questions: Question[],
): QuestionsValidationResult {
  const questionErrors: Record<number, string[]> = {}
  const generalErrors: string[] = []

  questions.forEach((question, index) => {
    const errors = collectQuestionErrors(question)

    if (errors.length > 0) {
      questionErrors[index] = errors
    }
  })

  if (questions.length === 0) {
    generalErrors.push("A lista deve ter ao menos uma questão.")
  }

  return {
    valid:
      Object.keys(questionErrors).length === 0 && generalErrors.length === 0,
    questionErrors,
    generalErrors,
  }
}

export function validateExam(exam: ExamResponse): ExamValidationResult {
  const questionsValidation = validateQuestions(exam.questions)
  const title = exam.title.trim()
  let titleError: string | null = null

  if (!title) {
    titleError = "O título não pode ficar vazio."
  } else if (title.length < 3) {
    titleError = "O título deve ter pelo menos 3 caracteres."
  } else if (title.length > 150) {
    titleError = "O título deve ter no máximo 150 caracteres."
  }

  return {
    ...questionsValidation,
    titleError,
    valid: questionsValidation.valid && titleError === null,
  }
}
