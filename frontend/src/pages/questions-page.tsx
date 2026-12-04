import { useMutation } from "@tanstack/react-query"
import {
  ListChecksIcon,
  PencilIcon,
  SaveIcon,
  XIcon,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { ErrorAlert } from "@/components/shared/error-alert"
import { PageHeader } from "@/components/shared/page-header"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { DocumentReference } from "@/features/documents/components/document-reference"
import { generateQuestions } from "@/features/questions/api"
import { QuestionForm } from "@/features/questions/components/question-form"
import { QuestionEditorList } from "@/features/questions/components/question-editor"
import { QuestionsResult } from "@/features/questions/components/questions-result"
import {
  cloneQuestions,
  normalizeQuestions,
  validateQuestions,
  type QuestionsValidationResult,
} from "@/features/questions/draft"
import {
  buildQuestionTypes,
  type QuestionFormValues,
  type Question,
} from "@/features/questions/schemas"
import { normalizeApiError } from "@/lib/api-error"

export function QuestionsPage() {
  const resultsRef = useRef<HTMLDivElement>(null)
  const [savedDraft, setSavedDraft] = useState<Question[] | null>(null)
  const [draft, setDraft] = useState<Question[] | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [validation, setValidation] =
    useState<QuestionsValidationResult | null>(null)

  const generateMutation = useMutation({
    mutationFn: generateQuestions,
    onSuccess: (questions) => {
      const clonedQuestions = cloneQuestions(questions)

      setSavedDraft(clonedQuestions)
      setDraft(clonedQuestions)
      setIsEditing(false)
      setValidation(null)
    },
    onError: (error) => {
      toast.error(normalizeApiError(error).message)
    },
  })

  useEffect(() => {
    if (generateMutation.isSuccess) {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }, [generateMutation.data, generateMutation.isSuccess])

  function handleSubmit(values: QuestionFormValues) {
    generateMutation.mutate({
      query: values.query,
      types: buildQuestionTypes(values),
    })
  }

  function handleEdit() {
    if (!savedDraft) {
      return
    }

    setDraft(cloneQuestions(savedDraft))
    setIsEditing(true)
    setValidation(null)
  }

  function handleDraftChange(questions: Question[]) {
    setDraft(questions)
    setValidation(null)
  }

  function handleCancel() {
    if (savedDraft) {
      setDraft(cloneQuestions(savedDraft))
    }

    setIsEditing(false)
    setValidation(null)
  }

  function handleSave() {
    if (!draft) {
      return
    }

    const normalizedQuestions = normalizeQuestions(draft)
    const result = validateQuestions(normalizedQuestions)

    setValidation(result)

    if (!result.valid) {
      toast.error("Revise os campos destacados antes de salvar.")
      return
    }

    setSavedDraft(normalizedQuestions)
    setDraft(normalizedQuestions)
    setIsEditing(false)
    setValidation(null)
    toast.success("Alterações salvas.")
  }

  return (
    <>
      <PageHeader
        title="Gerar questões"
        description="Configure a consulta e a distribuição das questões. O contexto é recuperado automaticamente pelo RAG a partir do documento indexado."
      />

      <DocumentReference />

      <QuestionForm
        onSubmit={handleSubmit}
        isSubmitting={generateMutation.isPending}
      />

      {generateMutation.isError ? (
        <ErrorAlert
          error={generateMutation.error}
          title="Não foi possível gerar as questões"
        />
      ) : null}

      <div ref={resultsRef} className="scroll-mt-24">
        {generateMutation.isPending ? (
          <Card>
            <CardHeader>
              <CardTitle>Gerando questões</CardTitle>
              <CardDescription>
                O modelo pode levar alguns segundos para responder.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-16 w-full" />
            </CardContent>
          </Card>
        ) : savedDraft && draft ? (
          <section className="space-y-4" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-lg font-semibold">
                  Questões geradas
                </h2>
                <p className="text-sm text-muted-foreground">
                  {draft.length} {draft.length === 1 ? "questão" : "questões"}
                  {isEditing
                    ? " · edição local, sem persistência"
                    : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {isEditing ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleCancel}
                    >
                      <XIcon />
                      Cancelar
                    </Button>
                    <Button type="button" onClick={handleSave}>
                      <SaveIcon />
                      Salvar alterações
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleEdit}
                  >
                    <PencilIcon />
                    Editar
                  </Button>
                )}
              </div>
            </div>

            {validation && !validation.valid ? (
              <Alert variant="destructive">
                <ListChecksIcon />
                <AlertTitle>Existem campos inválidos</AlertTitle>
                <AlertDescription>
                  Corrija os erros indicados em cada questão antes de salvar.
                </AlertDescription>
              </Alert>
            ) : null}

            {isEditing ? (
              <QuestionEditorList
                questions={draft}
                errors={validation?.questionErrors ?? {}}
                onChange={handleDraftChange}
              />
            ) : (
              <QuestionsResult questions={draft} />
            )}
          </section>
        ) : (
          <Card className="border-dashed">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ListChecksIcon className="size-4" />
                Resultado
              </CardTitle>
              <CardDescription>
                As questões geradas aparecerão aqui, com alternativas, gabarito,
                explicações e critérios de correção.
              </CardDescription>
            </CardHeader>
          </Card>
        )}
      </div>
    </>
  )
}
