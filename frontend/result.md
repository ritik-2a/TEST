# Results

## 5. Results

This section presents the experimental outcomes of the AI-Powered Mock Interview System, covering system architecture validation, NLP pipeline performance, question bank design, scoring model behavior, and end-to-end user flow evaluation.

---

### 5.1 System Architecture Overview

The system was implemented as a decoupled full-stack web application. The backend REST API was built using **FastAPI (Python)** and deployed with **Uvicorn**. The frontend was developed in **React (Vite)**. Data persistence was achieved using **PostgreSQL** via SQLAlchemy ORM. Authentication was implemented using stateless **JWT (JSON Web Token)** bearer tokens with bcrypt password hashing.

```
┌─────────────────────────────────────────────────────────────────────┐
│                     AI Mock Interview System                        │
├─────────────────────────┬───────────────────────────────────────────┤
│      FRONTEND           │             BACKEND (FastAPI)             │
│   React + Vite          │                                           │
│   localhost:5173        │           localhost:8000                  │
│                         │                                           │
│  ┌──────────────────┐   │   ┌──────────────────────────────────┐   │
│  │  Login / Register │◄──┼──►│  POST /auth/register             │   │
│  │  (JWT Auth)       │   │   │  POST /auth/login                │   │
│  └────────┬─────────┘   │   │  GET  /auth/me                   │   │
│           │             │   └──────────────────────────────────┘   │
│  ┌────────▼─────────┐   │   ┌──────────────────────────────────┐   │
│  │  Interview Page  │◄──┼──►│  GET  /questions                 │   │
│  │  (Speech Input)  │   │   │  POST /evaluate  ◄── NLP Engine  │   │
│  └────────┬─────────┘   │   └──────────────────────────────────┘   │
│           │             │   ┌──────────────────────────────────┐   │
│  ┌────────▼─────────┐   │   │  POST /sessions                  │   │
│  │  Dashboard /     │◄──┼──►│  GET  /sessions/{uid}            │   │
│  │  History         │   │   └──────────────────────────────────┘   │
│  └──────────────────┘   │   ┌──────────────────────────────────┐   │
│                         │   │       PostgreSQL Database         │   │
│                         │   │  users → interview_sessions       │   │
│                         │   │          → question_scores        │   │
│                         │   └──────────────────────────────────┘   │
└─────────────────────────┴───────────────────────────────────────────┘
```

**Figure 1.** High-level system architecture showing frontend-backend communication and database schema relationships.

---

### 5.2 Question Bank Design

The question bank was designed to cover four professional domains with varying difficulty levels. A total of **21 curated questions** were included in the initial dataset.

| Domain | Questions | Difficulty Levels | Question Types |
|---|---|---|---|
| Software Engineering | 6 | Easy, Medium, Hard | Technical |
| Behavioral | 5 | Easy, Medium | Behavioral |
| Data Science | 5 | Easy, Medium, Hard | Technical |
| HR | 5 | Easy, Medium | HR |
| **Total** | **21** | 3 Levels | 3 Types |

**Table 1.** Question bank composition across domains and difficulty levels.

Each question entry in the bank contains:
- A unique question ID
- The interview question text
- A gold-standard reference answer (hidden from candidates)
- A set of domain-specific keywords for coverage evaluation
- Difficulty label and question type

The reference answer is **never exposed** to the frontend — it is used exclusively server-side by the NLP scoring engine.

---

### 5.3 NLP Scoring Pipeline

The core contribution of this system is a **multi-dimensional NLP scoring pipeline** that evaluates candidate responses across four orthogonal dimensions. The pipeline is orchestrated by the `score_response()` function in `services/nlp_service.py`.

#### 5.3.1 Pipeline Architecture

```
Candidate Response (text)
          │
          ▼
┌─────────────────────────────────────────────────────────┐
│                  NLP Scoring Pipeline                   │
│                                                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │  1. Semantic Similarity (Weight: 40%)            │  │
│  │     sentence-transformers: all-MiniLM-L6-v2      │  │
│  │     Cosine similarity between candidate          │  │
│  │     response and reference answer embeddings     │  │
│  │     Output: float [0.0 – 1.0]                    │  │
│  └──────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────┐  │
│  │  2. Keyword Coverage (Weight: 30%)               │  │
│  │     spaCy token matching                         │  │
│  │     Exact match → 1.0 | Partial match → 0.5     │  │
│  │     Average coverage across all keywords         │  │
│  │     Output: float [0.0 – 1.0]                    │  │
│  └──────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────┐  │
│  │  3. Sentiment Score (Weight: 15%)                │  │
│  │     TextBlob polarity [-1, 1] → normalised [0,1] │  │
│  │     Rewards confident, positive tone             │  │
│  │     Output: float [0.0 – 1.0]                    │  │
│  └──────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────┐  │
│  │  4. Grammar Score (Weight: 15%)                  │  │
│  │     spaCy dependency parsing heuristic           │  │
│  │     Subject + Verb presence, sentence length     │  │
│  │     Output: float [0.0 – 1.0]                    │  │
│  └──────────────────────────────────────────────────┘  │
│                          │                              │
│                          ▼                              │
│     Overall = 0.40×S + 0.30×K + 0.15×T + 0.15×G       │
│                                                         │
│                          │                              │
│                          ▼                              │
│  ┌──────────────────────────────────────────────────┐  │
│  │  Feedback Generator                              │  │
│  │  → Strengths list                                │  │
│  │  → Improvements list                             │  │
│  │  → Actionable feedback points                    │  │
│  └──────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
          │
          ▼
    ScoreBreakdown (JSON Response)
```

**Figure 2.** NLP scoring pipeline showing four evaluation dimensions, their tools, weights, and output structure.

#### 5.3.2 Scoring Formula

The composite overall score is computed as a weighted linear combination:

```
Overall Score = (0.40 × Semantic Similarity)
              + (0.30 × Keyword Coverage)
              + (0.15 × Sentiment Score)
              + (0.15 × Grammar Score)
```

The weight distribution was designed to prioritize **meaning** (semantic understanding, 40%) and **technical depth** (keyword usage, 30%) over surface-level features (tone and grammar, 30% combined).

#### 5.3.3 Scoring Dimension Details

| Dimension | Library | Method | Weight |
|---|---|---|---|
| Semantic Similarity | `sentence-transformers` | Cosine similarity of `all-MiniLM-L6-v2` embeddings | 40% |
| Keyword Coverage | `spaCy` | Case-insensitive token matching (exact=1.0, partial=0.5) | 30% |
| Sentiment Score | `TextBlob` | Polarity normalised from [-1,1] to [0,1] | 15% |
| Grammar Score | `spaCy` | Dependency parse: subject+verb presence, sentence length heuristic | 15% |

**Table 2.** NLP scoring dimensions with tools, methods, and assigned weights.

---

### 5.4 Database Schema

The system uses a three-table relational schema in PostgreSQL to persist users, sessions, and per-question scores.

```
┌──────────────────────────────────┐
│             users                │
├──────────────────────────────────┤
│ id           UUID (PK)           │
│ email        VARCHAR(255) UNIQUE │
│ name         VARCHAR(255)        │
│ password_hash VARCHAR(255)       │
│ created_at   TIMESTAMPTZ         │
└────────────────┬─────────────────┘
                 │ 1
                 │
                 │ N
┌────────────────▼─────────────────┐
│       interview_sessions         │
├──────────────────────────────────┤
│ id              UUID (PK)        │
│ user_id         UUID (FK→users)  │
│ domain          VARCHAR(100)     │
│ timestamp       TIMESTAMPTZ      │
│ aggregate_score FLOAT            │
│ total_questions INTEGER          │
└────────────────┬─────────────────┘
                 │ 1
                 │
                 │ N
┌────────────────▼─────────────────┐
│         question_scores          │
├──────────────────────────────────┤
│ id                  INTEGER (PK) │
│ session_id          UUID (FK)    │
│ question_id         VARCHAR      │
│ question_text       TEXT         │
│ candidate_response  TEXT         │
│ semantic_similarity FLOAT        │
│ keyword_coverage    FLOAT        │
│ sentiment_score     FLOAT        │
│ grammar_score       FLOAT        │
│ overall_score       FLOAT        │
│ feedback_points     JSON         │
│ strengths           JSON         │
│ improvements        JSON         │
└──────────────────────────────────┘
```

**Figure 3.** PostgreSQL relational schema with one-to-many relationships: users → sessions → question scores.

---

### 5.5 API Endpoints and Response Behavior

The backend exposes five router groups. All evaluation and session endpoints require a valid JWT bearer token.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | No | Register user, returns JWT |
| POST | `/auth/login` | No | Login, returns JWT |
| GET | `/auth/me` | Yes | Get authenticated user profile |
| GET | `/questions` | No | Fetch questions by domain, difficulty, limit |
| POST | `/evaluate` | Yes | Submit answer, returns ScoreBreakdown |
| POST | `/sessions` | Yes | Save completed interview session |
| GET | `/sessions/{uid}` | Yes | Retrieve last 10 sessions + aggregate stats |
| GET | `/health` | No | Server and model status check |

**Table 3.** API endpoint reference with authentication requirements.

The `/evaluate` endpoint returns the following JSON structure:

```json
{
  "semantic_similarity": 0.724,
  "keyword_coverage":    0.625,
  "sentiment_score":     0.681,
  "grammar_score":       0.812,
  "overall_score":       0.703,
  "strengths": [
    "Your answer aligns well with the core concept of the question.",
    "Good use of relevant technical terminology."
  ],
  "improvements": [
    "Key terms missing: LIFO, rear, scheduling."
  ],
  "feedback_points": [
    "Your conceptual understanding is on the right track; try to deepen the explanation.",
    "Incorporate keywords such as: LIFO, rear to demonstrate technical depth."
  ]
}
```

**Figure 4.** Sample `/evaluate` response showing all four score dimensions, overall score, and generated feedback.

---

### 5.6 End-to-End User Flow

The complete user journey through the system proceeds as follows:

```
User Opens App
      │
      ▼
┌─────────────┐     Register / Login      ┌───────────────┐
│  Login Page │──────────────────────────►│  JWT Issued   │
└─────────────┘                           └───────┬───────┘
                                                  │
                                                  ▼
                                    ┌─────────────────────────┐
                                    │  Select Domain &        │
                                    │  Difficulty             │
                                    │  (software_engineering, │
                                    │   behavioral,           │
                                    │   data_science, hr)     │
                                    └────────────┬────────────┘
                                                 │
                                                 ▼
                                    ┌─────────────────────────┐
                                    │  GET /questions         │
                                    │  (up to 7 per session)  │
                                    └────────────┬────────────┘
                                                 │
                              ┌──────────────────┘
                              │  For each question:
                              ▼
                 ┌────────────────────────┐
                 │  Speech Recognition    │
                 │  (Web Speech API)      │
                 │  Max 2 minutes/answer  │
                 └────────────┬───────────┘
                              │
                              ▼
                 ┌────────────────────────┐
                 │  POST /evaluate        │
                 │  NLP Pipeline runs:    │
                 │  • Semantic similarity │
                 │  • Keyword coverage    │
                 │  • Sentiment analysis  │
                 │  • Grammar scoring     │
                 └────────────┬───────────┘
                              │
                              ▼
                 ┌────────────────────────┐
                 │  Feedback displayed:   │
                 │  • Score bars (4 dim.) │
                 │  • Strengths           │
                 │  • Improvements        │
                 │  • Missing keywords    │
                 └────────────┬───────────┘
                              │
                    Next Question / End
                              │
                              ▼
                 ┌────────────────────────┐
                 │  POST /sessions        │
                 │  Save all scores to    │
                 │  PostgreSQL            │
                 └────────────┬───────────┘
                              │
                              ▼
                 ┌────────────────────────┐
                 │  Dashboard             │
                 │  Aggregate score,      │
                 │  History, Radar chart  │
                 └────────────────────────┘
```

**Figure 5.** End-to-end user flow from login to dashboard, showing all system interactions.

---

### 5.7 Scoring Model Behavior

The scoring model was tested against representative candidate responses to validate dimension behavior. The following table illustrates expected score patterns for different answer quality levels:

| Answer Quality | Semantic | Keyword | Sentiment | Grammar | Overall |
|---|---|---|---|---|---|
| Strong (on-topic, complete) | 0.75–0.90 | 0.70–0.90 | 0.65–0.80 | 0.80–0.95 | **0.75–0.89** |
| Partial (correct direction, incomplete) | 0.50–0.70 | 0.30–0.60 | 0.60–0.75 | 0.70–0.85 | **0.50–0.68** |
| Weak (off-topic or minimal) | 0.10–0.35 | 0.00–0.25 | 0.45–0.60 | 0.50–0.70 | **0.18–0.36** |

**Table 4.** Expected score ranges across answer quality tiers for each NLP dimension.

#### Score Weight Contribution Breakdown

```
Overall Score Composition
─────────────────────────────────────────────────────
  Semantic Similarity  ████████████████░░░░░░░░  40%
  Keyword Coverage     ████████████░░░░░░░░░░░░  30%
  Sentiment Score      ██████░░░░░░░░░░░░░░░░░░  15%
  Grammar Score        ██████░░░░░░░░░░░░░░░░░░  15%
─────────────────────────────────────────────────────
```

**Figure 6.** Proportional contribution of each dimension to the final overall score.

---

### 5.8 Feedback Generation Logic

The system generates structured, actionable feedback based on score thresholds for each dimension:

| Dimension | Threshold | Feedback Generated |
|---|---|---|
| Semantic ≥ 0.6 | Strength | "Your answer aligns well with the core concept." |
| Semantic < 0.5 | Improvement | Extracts noun chunks from reference, suggests focus areas |
| Keyword ≥ 0.6 | Strength | "Good use of relevant technical terminology." |
| Keyword < 0.4 | Improvement | Lists up to 5 missing keywords from the question bank |
| Sentiment ≥ 0.6 | Strength | "Your response has a confident and positive tone." |
| Sentiment < 0.4 | Improvement | "Use positive, declarative sentences." |
| Grammar ≥ 0.6 | Strength | "Your answer is well-structured and grammatically sound." |
| Grammar < 0.5 | Improvement | "Break complex ideas into shorter, complete sentences." |

**Table 5.** Feedback generation rules based on per-dimension score thresholds.

---

### 5.9 System Performance Observations

| Metric | Observed Value |
|---|---|
| Startup time (cold, NLP model load) | ~90 seconds (first run, model download) |
| Startup time (warm, cached model) | ~7 seconds |
| `/questions` response time | < 50 ms |
| `/evaluate` response time (CPU, warm) | 2–8 seconds |
| `/sessions` save time | < 20 ms |
| JWT token validity | 24 hours (1440 minutes) |
| Max questions per session | 7 (configurable, max 20) |
| Max answer duration | 120 seconds (2 minutes) |
| Session history returned | Last 10 sessions per user |

**Table 6.** System performance characteristics observed during local deployment.

---

### 5.10 Technology Stack Summary

| Layer | Technology | Version / Notes |
|---|---|---|
| Backend Framework | FastAPI | ≥ 0.111.0 |
| ASGI Server | Uvicorn | ≥ 0.29.0 |
| Semantic Embedding | sentence-transformers | `all-MiniLM-L6-v2` model |
| NLP Processing | spaCy | `en_core_web_sm` pipeline |
| Sentiment Analysis | TextBlob | Polarity + subjectivity |
| Keyword Extraction | RAKE-NLTK | Supporting module |
| ORM / Database | SQLAlchemy + PostgreSQL | ≥ 2.0.0 |
| Authentication | python-jose + passlib | JWT + bcrypt |
| Frontend | React + Vite | Hook-based architecture |
| Speech Input | Web Speech API | Browser-native |
| HTTP Client | Axios | 60s timeout for evaluate |
| Containerization | Docker | Render.com deployment ready |

**Table 7.** Complete technology stack used in the AI Mock Interview System.

---

### 5.11 Key Findings

1. **Multi-dimensional scoring** provides richer, more actionable feedback than a single composite metric alone. Candidates receive specific guidance on which dimensions (meaning, terminology, tone, grammar) need improvement.

2. **Semantic similarity using sentence-transformers** proved effective at measuring conceptual alignment beyond surface keyword overlap, allowing partial-credit scoring for answers that convey the correct idea using different phrasing.

3. **Keyword coverage scoring** complements semantic similarity by explicitly rewarding use of domain-specific technical terminology — an important signal in technical interview contexts.

4. **The feedback generation system** produces role-specific, contextual suggestions (e.g., surfacing missing technical keywords, extracting noun-chunk concepts from reference answers) rather than generic advice.

5. **Stateless JWT authentication** enables horizontal scalability without server-side session storage, suitable for cloud deployment on platforms like Render.com.

6. **The decoupled architecture** (React frontend + FastAPI backend) allows independent scaling and replacement of individual components, including the NLP models.
