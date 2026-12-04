import { useMutation } from "@tanstack/react-query"
import {
  BookOpenCheckIcon,
  DownloadIcon,
  FileTextIcon,
  Loader2Icon,
} from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { ErrorAlert } from "@/components/shared/error-alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import type { ExamResponse } from "@/features/exams/schemas"
import { exportExamPdf } from "@/features/exports/api"
import type { PdfMode } from "@/features/exports/schemas"
import { validateExam } from "@/features/questions/draft"
import { normalizeApiError } from "@/lib/api-error"
import { downloadBlob } from "@/lib/download"
import { cn } from "@/lib/utils"

interface PdfExportDialogProps {
  exam: ExamResponse
}

export function PdfExportDialog({ exam }: PdfExportDialogProps) {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<PdfMode>("exam")

  const exportMutation = useMutation({
    mutationFn: (selectedMode: PdfMode) =>
      exportExamPdf({ exam, mode: selectedMode }),
    onSuccess: ({ blob, filename }) => {
      downloadBlob(blob, filename)
      toast.success("PDF gerado com sucesso.")
      setOpen(false)
    },
    onError: (error) => {
      toast.error(normalizeApiError(error).message)
    },
  })

  function handleOpenChange(nextOpen: boolean) {
    if (exportMutation.isPending) {
      return
    }

    setOpen(nextOpen)

    if (nextOpen) {
      exportMutation.reset()
    }
  }

  function handleExport() {
    const validation = validateExam(exam)

    if (!validation.valid) {
      toast.error("Salve e corrija a prova antes de gerar o PDF.")
      return
    }

    exportMutation.mutate(mode)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          <DownloadIcon />
          Baixar PDF
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Baixar PDF</DialogTitle>
          <DialogDescription>
            Escolha o formato do documento. As alterações salvas na prova serão
            usadas na geração.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <p className="text-sm font-medium">Tipo de documento</p>
          <RadioGroup
            value={mode}
            onValueChange={(value) => setMode(value as PdfMode)}
            disabled={exportMutation.isPending}
            className="gap-3"
          >
            <div
              className={cn(
                "flex gap-3 rounded-lg border p-3",
                mode === "exam" && "border-primary bg-primary/5",
              )}
            >
              <RadioGroupItem
                value="exam"
                id="pdf-mode-exam"
                className="mt-0.5"
              />
              <div className="space-y-1">
                <Label
                  htmlFor="pdf-mode-exam"
                  className="flex items-center gap-2"
                >
                  <FileTextIcon className="size-4" />
                  Prova
                </Label>
                <p className="text-xs text-muted-foreground">
                  Título, questões numeradas e enunciados, sem gabarito.
                </p>
              </div>
            </div>

            <div
              className={cn(
                "flex gap-3 rounded-lg border p-3",
                mode === "review" && "border-primary bg-primary/5",
              )}
            >
              <RadioGroupItem
                value="review"
                id="pdf-mode-review"
                className="mt-0.5"
              />
              <div className="space-y-1">
                <Label
                  htmlFor="pdf-mode-review"
                  className="flex items-center gap-2"
                >
                  <BookOpenCheckIcon className="size-4" />
                  Trabalho de revisão
                </Label>
                <p className="text-xs text-muted-foreground">
                  Mesmo formato da prova, com gabarito, explicações e critérios
                  ao final.
                </p>
              </div>
            </div>
          </RadioGroup>
        </div>

        {exportMutation.isError ? (
          <ErrorAlert
            error={exportMutation.error}
            title="Não foi possível gerar o PDF"
          />
        ) : null}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={exportMutation.isPending}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleExport}
            disabled={exportMutation.isPending}
          >
            {exportMutation.isPending ? (
              <Loader2Icon className="animate-spin" />
            ) : (
              <DownloadIcon />
            )}
            Gerar PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
