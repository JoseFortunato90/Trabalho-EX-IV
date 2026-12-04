import { useMutation } from "@tanstack/react-query"
import {
  CircleAlertIcon,
  NotebookPenIcon,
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
import { generateExam } from "@/features/exams/api"
import { ExamEditor } from "@/features/exams/components/exam-editor"
import { ExamForm } from "@/features/exams/components/exam-form"
import { ExamResult } from "@/features/exams/components/exam-result"
import { PdfExportDialog } from "@/features/exports/components/pdf-export-dialog"
import type {
  ExamFormValues,
  ExamResponse,
} from "@/features/exams/schemas"
import {
  cloneExam,
  normalizeExam,
  validateExam,
  type ExamValidationResult,
} from "@/features/questions/draft"
import { normalizeApiError } from "@/lib/api-error"

export function ExamsPage() {
  const resultsRef = useRef<HTMLDivElement>(null)
  const [savedDraft, setSavedDraft] = useState<ExamResponse | null>(null)
  const [draft, setDraft] = useState<ExamResponse | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [validation, setValidation] =
    useState<ExamValidationResult | null>(null)

  const generateMutation = useMutation({
    mutationFn: generateExam,
    onSuccess: (exam) => {
      const clonedExam = cloneExam(exam)

      setSavedDraft(clonedExam)
      setDraft(clonedExam)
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

  function handleSubmit(values: ExamFormValues) {
    generateMutation.mutate(values)
  }

  function handleEdit() {
    if (!savedDraft) {
      return
    }

    setDraft(cloneExam(savedDraft))
    setIsEditing(true)
    setValidation(null)
  }

  function handleDraftChange(exam: ExamResponse) {
    setDraft(exam)
    setValidation(null)
  }

  function handleCancel() {
    if (savedDraft) {
      setDraft(cloneExam(savedDraft))
    }

    setIsEditing(false)
    setValidation(null)
  }

  function handleSave() {
    if (!draft) {
      return
    }

    const normalizedExam = normalizeExam(draft)
    const result = validateExam(normalizedExam)

    setValidation(result)

    if (!result.valid) {
      toast.error("Revise os campos destacados antes de salvar.")
      return
    }

    setSavedDraft(normalizedExam)
    setDraft(normalizedExam)
    setIsEditing(false)
    setValidation(null)
    toast.success("Alterações salvas.")
  }

  return (
    <>
      <PageHeader
        title="Gerar prova"
        description="Monte uma prova completa com título, quantidade total e distribuição entre questões objetivas e subjetivas."
      />

      <DocumentReference />

      <ExamForm onSubmit={handleSubmit} isSubmitting={generateMutation.isPending} />

      {generateMutation.isError ? (
        <ErrorAlert
          error={generateMutation.error}
          title="Não foi possível gerar a prova"
        />
      ) : null}

      <div ref={resultsRef} className="scroll-mt-24">
        {generateMutation.isPending ? (
          <Card>
            <CardHeader>
              <CardTitle>Gerando prova</CardTitle>
              <CardDescription>
                O modelo pode levar alguns segundos para responder.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Skeleton className="h-6 w-1/2" />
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
                  Prova gerada
                </h2>
                <p className="text-sm text-muted-foreground">
                  {draft.questions.length}{" "}
                  {draft.questions.length === 1 ? "questão" : "questões"}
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
                  <>
                    <PdfExportDialog exam={savedDraft} />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleEdit}
                    >
                      <PencilIcon />
                      Editar
                    </Button>
                  </>
                )}
              </div>
            </div>

            {validation && !validation.valid ? (
              <Alert variant="destructive">
                <CircleAlertIcon />
                <AlertTitle>Existem campos inválidos</AlertTitle>
                <AlertDescription>
                  Corrija o título e os erros indicados em cada questão antes de
                  salvar.
                </AlertDescription>
              </Alert>
            ) : null}

            {isEditing ? (
              <ExamEditor
                exam={draft}
                validation={
                  validation ?? {
                    valid: true,
                    titleError: null,
                    questionErrors: {},
                    generalErrors: [],
                  }
                }
                onChange={handleDraftChange}
              />
            ) : (
              <ExamResult exam={draft} />
            )}
          </section>
        ) : (
          <Card className="border-dashed">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <NotebookPenIcon className="size-4" />
                Resultado
              </CardTitle>
              <CardDescription>
                A prova gerada aparecerá aqui, com as questões organizadas por
                tipo e a opção de exibir ou ocultar o gabarito.
              </CardDescription>
            </CardHeader>
          </Card>
        )}
      </div>
    </>
  )
}
