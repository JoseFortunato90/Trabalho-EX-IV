import { CircleAlertIcon } from "lucide-react"

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { ExamValidationResult } from "@/features/questions/draft"
import { QuestionEditorList } from "@/features/questions/components/question-editor"
import type { ExamResponse } from "@/features/exams/schemas"

interface ExamEditorProps {
  exam: ExamResponse
  validation: ExamValidationResult
  onChange: (exam: ExamResponse) => void
}

export function ExamEditor({ exam, validation, onChange }: ExamEditorProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Editar prova</CardTitle>
        <CardDescription>
          As alterações ficam apenas nesta sessão e podem ser usadas na geração
          do PDF.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="exam-editor-title">Título da prova</Label>
          <Input
            id="exam-editor-title"
            value={exam.title}
            onChange={(event) =>
              onChange({ ...exam, title: event.target.value })
            }
          />
          {validation.titleError ? (
            <p className="text-sm text-destructive">{validation.titleError}</p>
          ) : null}
        </div>

        {validation.generalErrors.length > 0 ? (
          <Alert variant="destructive">
            <CircleAlertIcon />
            <AlertTitle>Revise a prova</AlertTitle>
            <AlertDescription>
              <ul className="list-disc space-y-1 pl-4">
                {validation.generalErrors.map((error) => (
                  <li key={error}>{error}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        ) : null}

        <QuestionEditorList
          questions={exam.questions}
          errors={validation.questionErrors}
          onChange={(questions) => onChange({ ...exam, questions })}
        />
      </CardContent>
    </Card>
  )
}
