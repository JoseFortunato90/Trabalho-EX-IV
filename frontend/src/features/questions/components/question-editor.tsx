import {
  ArrowDownIcon,
  ArrowUpIcon,
  CircleAlertIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react"

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import {
  ALTERNATIVE_LETTERS,
  moveQuestion,
  removeQuestionAt,
  updateQuestionAt,
} from "@/features/questions/draft"
import type {
  Question,
  QuestionType,
} from "@/features/questions/schemas"

const TYPE_LABELS: Record<QuestionType, string> = {
  multiple_choice: "Objetiva",
  subjective: "Subjetiva",
}

interface QuestionEditorProps {
  question: Question
  index: number
  total: number
  errors?: string[]
  onChange: (question: Question) => void
  onRemove: () => void
  onMoveUp: () => void
  onMoveDown: () => void
}

export function QuestionEditor({
  question,
  index,
  total,
  errors = [],
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
}: QuestionEditorProps) {
  const questionNumber = index + 1

  function updateAlternative(letter: string, value: string) {
    onChange({
      ...question,
      alternatives: {
        ...(question.alternatives ?? {}),
        [letter]: value,
      },
    })
  }

  function updateCriterion(criterionIndex: number, value: string) {
    const criteria = [...(question.grading_criteria ?? [])]
    criteria[criterionIndex] = value

    onChange({
      ...question,
      grading_criteria: criteria,
    })
  }

  function addCriterion() {
    onChange({
      ...question,
      grading_criteria: [...(question.grading_criteria ?? []), ""],
    })
  }

  function removeCriterion(criterionIndex: number) {
    onChange({
      ...question,
      grading_criteria: (question.grading_criteria ?? []).filter(
        (_, currentIndex) => currentIndex !== criterionIndex,
      ),
    })
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>Questão {questionNumber}</CardTitle>
            <Badge variant="secondary">{TYPE_LABELS[question.type]}</Badge>
          </div>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onMoveUp}
              disabled={index === 0}
              aria-label={`Mover questão ${questionNumber} para cima`}
            >
              <ArrowUpIcon />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onMoveDown}
              disabled={index === total - 1}
              aria-label={`Mover questão ${questionNumber} para baixo`}
            >
              <ArrowDownIcon />
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="icon-sm"
              onClick={onRemove}
              aria-label={`Remover questão ${questionNumber}`}
            >
              <Trash2Icon />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor={`question-${index}-statement`}>Enunciado</Label>
          <Textarea
            id={`question-${index}-statement`}
            value={question.statement}
            onChange={(event) =>
              onChange({ ...question, statement: event.target.value })
            }
            rows={3}
          />
        </div>

        {question.type === "multiple_choice" ? (
          <>
            <div className="space-y-2">
              {ALTERNATIVE_LETTERS.map((letter) => (
                <div key={letter} className="flex items-center gap-2">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-muted text-xs font-semibold">
                    {letter}
                  </span>
                  <Input
                    aria-label={`Alternativa ${letter} da questão ${questionNumber}`}
                    value={question.alternatives?.[letter] ?? ""}
                    onChange={(event) =>
                      updateAlternative(letter, event.target.value)
                    }
                  />
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <Label htmlFor={`question-${index}-correct-answer`}>
                Resposta correta
              </Label>
              <Select
                value={question.correct_answer || undefined}
                onValueChange={(value) =>
                  onChange({ ...question, correct_answer: value })
                }
              >
                <SelectTrigger
                  id={`question-${index}-correct-answer`}
                  className="w-44"
                >
                  <SelectValue placeholder="Selecione a alternativa" />
                </SelectTrigger>
                <SelectContent>
                  {ALTERNATIVE_LETTERS.map((letter) => (
                    <SelectItem key={letter} value={letter}>
                      Alternativa {letter}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor={`question-${index}-explanation`}>
                Explicação
              </Label>
              <Textarea
                id={`question-${index}-explanation`}
                value={question.explanation ?? ""}
                onChange={(event) =>
                  onChange({ ...question, explanation: event.target.value })
                }
                rows={2}
              />
            </div>
          </>
        ) : (
          <>
            <Separator />
            <div className="space-y-2">
              <Label htmlFor={`question-${index}-expected-answer`}>
                Resposta esperada
              </Label>
              <Textarea
                id={`question-${index}-expected-answer`}
                value={question.expected_answer ?? ""}
                onChange={(event) =>
                  onChange({
                    ...question,
                    expected_answer: event.target.value,
                  })
                }
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium">Critérios de correção</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addCriterion}
                >
                  <PlusIcon />
                  Adicionar critério
                </Button>
              </div>

              {(question.grading_criteria ?? []).map((criterion, criterionIndex) => (
                <div
                  key={`criterion-${criterionIndex}`}
                  className="flex items-center gap-2"
                >
                  <Input
                    aria-label={`Critério ${criterionIndex + 1} da questão ${questionNumber}`}
                    value={criterion}
                    onChange={(event) =>
                      updateCriterion(criterionIndex, event.target.value)
                    }
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeCriterion(criterionIndex)}
                    aria-label={`Remover critério ${criterionIndex + 1} da questão ${questionNumber}`}
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              ))}
            </div>
          </>
        )}

        {errors.length > 0 ? (
          <Alert variant="destructive">
            <CircleAlertIcon />
            <AlertTitle>Revise esta questão</AlertTitle>
            <AlertDescription>
              <ul className="list-disc space-y-1 pl-4">
                {errors.map((error) => (
                  <li key={error}>{error}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        ) : null}
      </CardContent>
    </Card>
  )
}

interface QuestionEditorListProps {
  questions: Question[]
  errors: Record<number, string[]>
  onChange: (questions: Question[]) => void
}

export function QuestionEditorList({
  questions,
  errors,
  onChange,
}: QuestionEditorListProps) {
  return (
    <div className="space-y-4">
      {questions.map((question, index) => (
        <QuestionEditor
          key={`question-editor-${index}`}
          question={question}
          index={index}
          total={questions.length}
          errors={errors[index]}
          onChange={(updatedQuestion) =>
            onChange(updateQuestionAt(questions, index, updatedQuestion))
          }
          onRemove={() => onChange(removeQuestionAt(questions, index))}
          onMoveUp={() => onChange(moveQuestion(questions, index, -1))}
          onMoveDown={() => onChange(moveQuestion(questions, index, 1))}
        />
      ))}
    </div>
  )
}
