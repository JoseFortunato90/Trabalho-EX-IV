from io import BytesIO

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pypdf import PdfReader

from app.routes.exam_pdf import router
from app.schemas.exam import ExamResponse
from app.services.pdf import build_exam_pdf


def build_exam() -> ExamResponse:
    return ExamResponse.model_validate(
        {
            "title": "Avaliação de Estruturas de Dados",
            "questions": [
                {
                    "type": "multiple_choice",
                    "statement": "Qual estrutura usa o princípio LIFO?",
                    "alternatives": {
                        "A": "Fila",
                        "B": "Pilha",
                        "C": "Lista",
                        "D": "Árvore",
                        "E": "Grafo",
                    },
                    "correct_answer": "B",
                    "explanation": "A pilha remove o último elemento inserido.",
                },
                {
                    "type": "subjective",
                    "statement": "Explique a complexidade da busca em uma árvore binária.",
                    "expected_answer": "A complexidade depende da altura da árvore.",
                    "grading_criteria": [
                        "Mencionar a altura da árvore.",
                        "Diferenciar o melhor e o pior caso.",
                    ],
                },
            ],
        }
    )


def extract_pdf_text(pdf: bytes) -> str:
    reader = PdfReader(BytesIO(pdf))
    return "\n".join(page.extract_text() or "" for page in reader.pages)


def test_pdf_exam_without_answer_key_has_no_answer_key() -> None:
    pdf = build_exam_pdf(build_exam(), include_answer_key=False)
    text = extract_pdf_text(pdf)

    assert pdf.startswith(b"%PDF")
    assert "Avaliação de Estruturas de Dados" in text
    assert "Qual estrutura usa o princípio LIFO?" in text
    assert "Gabarito" not in text


def test_pdf_review_includes_answer_key_details() -> None:
    pdf = build_exam_pdf(build_exam(), include_answer_key=True)
    text = extract_pdf_text(pdf)

    assert "Gabarito" in text
    assert "A pilha remove o último elemento inserido." in text
    assert "A complexidade depende da altura da árvore." in text
    assert "Mencionar a altura da árvore." in text


def test_pdf_handles_multiple_choice_without_explanation() -> None:
    exam = build_exam()
    exam.questions[0].explanation = None

    pdf = build_exam_pdf(exam, include_answer_key=True)

    assert pdf.startswith(b"%PDF")
    assert "Gabarito" in extract_pdf_text(pdf)


@pytest.fixture()
def client() -> TestClient:
    app = FastAPI()
    app.include_router(router)

    return TestClient(app)


def test_from_exam_route_returns_pdf(client: TestClient) -> None:
    response = client.post(
        "/exams/pdf/from-exam",
        params={"include_answer_key": "false"},
        json=build_exam().model_dump(),
    )

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert (
        response.headers["content-disposition"]
        == 'attachment; filename="avaliacao-de-estruturas-de-dados-prova.pdf"'
    )
    assert response.content.startswith(b"%PDF")


def test_from_exam_route_uses_review_filename(client: TestClient) -> None:
    response = client.post(
        "/exams/pdf/from-exam",
        params={"include_answer_key": "true"},
        json=build_exam().model_dump(),
    )

    assert response.status_code == 200
    assert (
        response.headers["content-disposition"]
        == 'attachment; filename="avaliacao-de-estruturas-de-dados-revisao.pdf"'
    )


def test_from_exam_route_rejects_invalid_question(client: TestClient) -> None:
    payload = build_exam().model_dump()
    payload["questions"][0]["correct_answer"] = "Z"

    response = client.post("/exams/pdf/from-exam", json=payload)

    assert response.status_code == 422
