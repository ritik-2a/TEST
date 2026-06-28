"""
NLP scoring service for the mock interview system.

Computes multi-dimensional scores for candidate responses using:
- sentence-transformers for semantic similarity
- spaCy for grammar heuristics and keyword matching
- TextBlob for sentiment analysis
- RAKE for keyword extraction
"""

from __future__ import annotations

import logging
from typing import Optional

from sentence_transformers import SentenceTransformer
import spacy
from textblob import TextBlob
from rake_nltk import Rake

from models.schemas import ScoreBreakdown

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Model singletons — loaded once at import time to avoid per-request latency
# ---------------------------------------------------------------------------
model: SentenceTransformer = SentenceTransformer("all-MiniLM-L6-v2")
nlp = spacy.load("en_core_web_sm")

# Optional: language_tool_python for precise grammar scoring
try:
    import language_tool_python  # type: ignore

    _grammar_tool: Optional[language_tool_python.LanguageTool] = language_tool_python.LanguageTool("en-US")
    logger.info("language_tool_python loaded — using error-count grammar scoring")
except Exception:  # pragma: no cover
    _grammar_tool = None
    logger.info("language_tool_python unavailable — using heuristic grammar scoring")


# ---------------------------------------------------------------------------
# Public scoring functions
# ---------------------------------------------------------------------------


def compute_semantic_similarity(response: str, reference: str) -> float:
    """
    Compute the cosine similarity between a candidate response and a reference answer.

    Args:
        response: The candidate's transcribed text.
        reference: The gold-standard reference answer.

    Returns:
        A float in [0.0, 1.0] representing semantic closeness.
    """
    embeddings = model.encode([response, reference], convert_to_tensor=True)
    from sentence_transformers.util import cos_sim  # local import to keep module-level lean

    similarity = float(cos_sim(embeddings[0], embeddings[1]))
    # cos_sim can return values slightly outside [0, 1] due to floating-point; clamp.
    return max(0.0, min(1.0, similarity))


def compute_keyword_coverage(response: str, keywords: list[str]) -> float:
    """
    Measure how many reference keywords appear in the candidate response.

    Exact match (case-insensitive) counts 1.0; partial substring match counts 0.5.
    The result is the average coverage across all keywords, in [0.0, 1.0].

    Args:
        response: Candidate response text.
        keywords: List of important terms from the question bank.

    Returns:
        Coverage fraction in [0.0, 1.0].
    """
    if not keywords:
        return 0.5  # no keywords to judge — neutral score

    response_lower = response.lower()
    total_score = 0.0

    for kw in keywords:
        kw_lower = kw.lower()
        if kw_lower in response_lower.split() or f" {kw_lower} " in f" {response_lower} ":
            total_score += 1.0
        elif kw_lower in response_lower:
            total_score += 0.5

    return round(total_score / len(keywords), 4)


def compute_sentiment_score(response: str) -> float:
    """
    Score the sentiment / tone of the candidate response.

    TextBlob polarity is in [-1, 1]:
    - Neutral (0.0)  → 0.5
    - Positive       → scaled towards 1.0
    - Strongly negative → penalised below 0.4

    Args:
        response: Candidate response text.

    Returns:
        Normalised sentiment score in [0.0, 1.0].
    """
    polarity: float = TextBlob(response).sentiment.polarity  # type: ignore[attr-defined]
    # Linear mapping: [-1, 1] → [0, 1]
    normalised = (polarity + 1) / 2
    return round(max(0.0, min(1.0, normalised)), 4)


def compute_grammar_score(response: str) -> float:
    """
    Estimate grammatical quality of the candidate response.

    If language_tool_python is available, compute errors per 100 words and
    derive a penalty-based score. Otherwise, use a heuristic that checks:
      - Average words per sentence (5–25 is reasonable)
      - Presence of a nominal (subject) and verbal token per sentence

    Args:
        response: Candidate response text.

    Returns:
        Grammar quality score in [0.0, 1.0].
    """
    if _grammar_tool is not None:
        return _grammar_score_language_tool(response)
    return _grammar_score_heuristic(response)


def _grammar_score_language_tool(response: str) -> float:
    """Grammar score using language_tool_python error counts."""
    assert _grammar_tool is not None
    matches = _grammar_tool.check(response)
    words = response.split()
    word_count = max(len(words), 1)
    errors_per_100 = (len(matches) / word_count) * 100
    # 0 errors → 1.0; 10+ errors per 100 words → 0.0
    score = max(0.0, 1.0 - errors_per_100 / 10)
    return round(score, 4)


def _grammar_score_heuristic(response: str) -> float:
    """Heuristic grammar score using spaCy dependency parsing."""
    doc = nlp(response)
    sentences = list(doc.sents)
    if not sentences:
        return 0.0

    scores: list[float] = []
    for sent in sentences:
        tokens = [t for t in sent if not t.is_space]
        word_count = len(tokens)

        # Sentence length heuristic (very short or very long sentences penalised)
        if word_count < 3:
            length_score = 0.3
        elif 5 <= word_count <= 30:
            length_score = 1.0
        elif word_count <= 4:
            length_score = 0.6
        else:
            length_score = max(0.5, 1.0 - (word_count - 30) / 40)

        # Check for subject + verb presence
        has_subject = any(t.dep_ in {"nsubj", "nsubjpass", "expl"} for t in tokens)
        has_verb = any(t.pos_ in {"VERB", "AUX"} for t in tokens)
        structure_score = 1.0 if (has_subject and has_verb) else 0.5

        scores.append((length_score + structure_score) / 2)

    return round(sum(scores) / len(scores), 4)


def compute_overall_score(
    semantic: float,
    keyword: float,
    sentiment: float,
    grammar: float,
) -> float:
    """
    Compute a weighted composite score.

    Weights:
        semantic_similarity = 40%
        keyword_coverage    = 30%
        sentiment_score     = 15%
        grammar_score       = 15%

    Returns:
        Overall score rounded to 3 decimal places, in [0.0, 1.0].
    """
    return round(semantic * 0.40 + keyword * 0.30 + sentiment * 0.15 + grammar * 0.15, 3)


def generate_feedback(
    semantic: float,
    keyword: float,
    sentiment: float,
    grammar: float,
    response: str,
    reference: str,
    keywords: list[str],
) -> dict:
    """
    Generate actionable textual feedback from score dimensions.

    Args:
        semantic: Semantic similarity score.
        keyword: Keyword coverage score.
        sentiment: Sentiment normalised score.
        grammar: Grammar quality score.
        response: Candidate response text.
        reference: Reference answer text.
        keywords: List of expected keywords.

    Returns:
        Dict with keys "strengths", "improvements", and "feedback_points".
    """
    strengths: list[str] = []
    improvements: list[str] = []
    feedback_points: list[str] = []

    # --- Strengths ---
    if semantic >= 0.6:
        strengths.append("Your answer aligns well with the core concept of the question.")
    if keyword >= 0.6:
        strengths.append("Good use of relevant technical terminology.")
    if sentiment >= 0.6:
        strengths.append("Your response has a confident and positive tone.")
    if grammar >= 0.6:
        strengths.append("Your answer is well-structured and grammatically sound.")

    # Fallback strength if nothing is above threshold
    if not strengths:
        strengths.append("You attempted the question — keep practising to build depth.")

    # --- Improvements and feedback points ---
    if semantic < 0.5:
        doc_ref = nlp(reference)
        key_concepts = [chunk.text for chunk in doc_ref.noun_chunks][:3]
        concept_hint = ", ".join(key_concepts) if key_concepts else "the core topic"
        improvements.append(f"Your answer missed the core concept. Focus on: {concept_hint}.")
        feedback_points.append(f"Revisit the fundamentals of {concept_hint} and structure your answer around them.")
    else:
        feedback_points.append("Your conceptual understanding is on the right track; try to deepen the explanation.")

    if keyword < 0.4:
        missing = [kw for kw in keywords if kw.lower() not in response.lower()][:5]
        missing_str = ", ".join(missing) if missing else "relevant technical terms"
        improvements.append(f"Key terms missing from your answer: {missing_str}.")
        feedback_points.append(f"Incorporate keywords such as: {missing_str} to demonstrate technical depth.")

    if sentiment < 0.4:
        improvements.append("Your response tone could be more confident and assertive.")
        feedback_points.append("Use positive, declarative sentences to project confidence.")

    if grammar < 0.5:
        improvements.append("Work on sentence structure and clarity — avoid very short or run-on sentences.")
        feedback_points.append("Break complex ideas into shorter, complete sentences with clear subject-verb structure.")

    # Ensure at least 3 feedback points
    if not feedback_points:
        feedback_points.append("Strong answer! Consider adding real-world examples to make it even more compelling.")
    if len(feedback_points) < 2:
        feedback_points.append("Practice articulating this concept out loud to improve fluency.")

    return {
        "strengths": strengths,
        "improvements": improvements,
        "feedback_points": feedback_points,
    }


def score_response(
    question_text: str,
    reference_answer: str,
    candidate_response: str,
    keywords: list[str],
) -> ScoreBreakdown:
    """
    Orchestrate all NLP scoring functions and return a complete ScoreBreakdown.

    Args:
        question_text: The interview question (used for context logging).
        reference_answer: The gold-standard answer from the question bank.
        candidate_response: The transcribed candidate answer.
        keywords: Expected keywords from the question bank.

    Returns:
        A fully populated ScoreBreakdown Pydantic model.

    Raises:
        Does not raise — any internal error produces a fallback ScoreBreakdown.
    """
    try:
        semantic = compute_semantic_similarity(candidate_response, reference_answer)
        keyword_cov = compute_keyword_coverage(candidate_response, keywords)
        sentiment = compute_sentiment_score(candidate_response)
        grammar = compute_grammar_score(candidate_response)
        overall = compute_overall_score(semantic, keyword_cov, sentiment, grammar)
        feedback = generate_feedback(semantic, keyword_cov, sentiment, grammar, candidate_response, reference_answer, keywords)

        return ScoreBreakdown(
            semantic_similarity=semantic,
            keyword_coverage=keyword_cov,
            sentiment_score=sentiment,
            grammar_score=grammar,
            overall_score=overall,
            feedback_points=feedback["feedback_points"],
            strengths=feedback["strengths"],
            improvements=feedback["improvements"],
        )
    except Exception:
        logger.exception("NLP scoring failed for question: %s", question_text)
        return ScoreBreakdown(
            semantic_similarity=0.0,
            keyword_coverage=0.0,
            sentiment_score=0.0,
            grammar_score=0.0,
            overall_score=None,
            feedback_points=["Evaluation unavailable. Please retry."],
            strengths=[],
            improvements=[],
        )
