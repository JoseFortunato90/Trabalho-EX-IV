# AGENTS.md — Backend

## 1. Objetivo

API FastAPI responsável por:

- receber e indexar documentos PDF/TXT no ChromaDB;
- recuperar contexto com RAG;
- gerar questões e provas com Ollama/Qwen;
- gerar PDFs de provas e de trabalhos de revisão com ReportLab.

O backend **não possui autenticação, banco de dados, persistência de provas ou
controle de usuários**. Documentos, questões e PDFs não são salvos em banco.

## 2. Execução

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Requisitos externos:

- Ollama em execução (`http://localhost:11434`);
- modelo `qwen3:1.7b` disponível;
- conexão com a internet na primeira execução para baixar o modelo de
  embeddings `sentence-transformers/all-MiniLM-L6-v2`.

O diretório de trabalho deve ser `backend/`, pois o ChromaDB usa o caminho
relativo `./chroma`.

## 3. Estrutura

```text
backend/
├── AGENTS.md
├── requirements.txt
├── requirements-dev.txt
├── pytest.ini
├── app/
│   ├── main.py          # criação do FastAPI e registro dos routers
│   ├── routes/          # endpoints HTTP
│   ├── schemas/         # contratos Pydantic de entrada e saída
│   ├── services/        # RAG, LLM e geração de PDF
│   └── models/          # modelos internos (atualmente vazio)
├── tests/               # testes com pytest
└── chroma/              # dados persistidos do vetor store
```

## 4. Endpoints

| Método | Rota | Função |
|---|---|---|
| GET | `/` | Health check |
| POST | `/documents/upload` | Indexa PDF/TXT no ChromaDB |
| POST | `/questions/generate` | Gera questões objetivas/subjetivas |
| POST | `/exams/generate` | Gera prova completa |
| POST | `/exams/pdf` | Gera prova com o LLM e devolve PDF |
| POST | `/exams/pdf/from-exam` | Converte uma prova já gerada em PDF |

### PDF

Os dois endpoints de PDF usam `build_exam_pdf` (`app/services/pdf.py`):

- `include_answer_key=false`: PDF de prova, sem gabarito.
- `include_answer_key=true` (padrão): PDF de revisão, com gabarito ao final.
- Questões subjetivas incluem linhas para resposta.
- O gabarito inclui respostas, explicações e critérios de correção.
- `POST /exams/pdf/from-exam` recebe `ExamResponse` no corpo e **não chama o
  LLM**, sendo o endpoint adequado para exportar provas editadas no frontend.
- O nome do arquivo é gerado a partir do título: `<titulo>-prova.pdf` ou
  `<titulo>-revisao.pdf`.

## 5. Regras de código

- Manter os contratos Pydantic em `app/schemas/`.
- Novas rotas devem preferencialmente ficar em um router próprio e ser
  registradas em `app/main.py`.
- Não alterar a lógica dos endpoints existentes ao adicionar funcionalidades.
- Serviços não devem depender de detalhes de HTTP; rotas cuidam de status e
  resposta.
- Validar entradas e respostas com Pydantic.
- Não criar persistência, autenticação ou banco sem decisão explícita.
- Manter compatibilidade com o frontend; o backend é a fonte da verdade do
  contrato.
- Não versionar `.venv`, `__pycache__`, `.pytest_cache` nem artefatos de teste.
- Componentes gerados/legados devem ser alterados apenas quando necessário.

## 6. Testes

Executar a partir de `backend/`:

```bash
pip install -r requirements-dev.txt
python -m pytest -q
```

Os testes de PDF não importam o fluxo de RAG/Ollama: o router é montado em uma
aplicação FastAPI isolada e o serviço `build_exam_pdf` é testado diretamente.
Isso evita download de embeddings e dependência de serviços externos.

Para testar o endpoint `/exams/pdf` (que chama o LLM), é necessário ter Ollama
e o modelo configurado, ou mockar `app.services.llm.generate_exam`.

## 7. Gitflow

- `master`: versão estável.
- `develop`: integração.
- Branches de trabalho: `feature/backend-...`, `fix/backend-...`,
  `refactor/backend-...`.
- Commits seguem Conventional Commits:
  - `feat(backend): ...`
  - `fix(backend): ...`
  - `test(backend): ...`
  - `docs(backend): ...`
  - `chore(backend): ...`
- A integração é feita por Pull Request para `develop`.
- Não fazer push nem merge sem solicitação explícita.

## 8. Limitações conhecidas

- O RAG busca em toda a coleção Chroma; não há filtro por `document_id`.
- Não há endpoints para listar ou remover documentos.
- Não há persistência de questões, provas, edições ou PDFs.
- A geração depende de Ollama local e pode ser lenta.
- O upload não limita tamanho no backend; o frontend limita a 20 MB.
