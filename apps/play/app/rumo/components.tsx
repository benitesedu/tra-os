"use client";

import { ArrowRight, Check, LockKeyhole, RotateCcw, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { RumoIllustrationView } from "../../../../packages/rumo-engine/illustration";
import type { RumoIllustration, RumoLocale } from "../../../../packages/rumo-engine/types";

type Payload = {
  stage: number;
  chapter: { title: string; subtitle: string };
  illustration: RumoIllustration;
    day: {
      day: number;
      layer: string;
      type: string;
      kind: string;
    title: string;
    story: string;
    clue: string;
    question: string;
    options: { id: string; label: string }[];
  };
  testMode: boolean;
};

type Result = {
  correct: boolean;
  failed: boolean;
  ended: boolean;
  final: boolean;
  points: number;
  clue: string | null;
  story: string | null;
  explanation: string | null;
  correctOption: { id: string; label: string } | null;
  nextStage: number | null;
};

type HistoryItem = { stage: number; points: number; correct: boolean; clue: string };

export function RumoGame({
  language,
  onBack,
  labels,
}: {
  language: RumoLocale;
  onBack: () => void;
  labels: {
    back: string;
    continue: string;
    recap: string;
    progress: string;
    discovered: string;
    today: string;
    attempts: string;
    answer: string;
    confirm: string;
    wrong: string;
    correct: string;
    next: string;
    final: string;
    finalSuccess: string;
    finalFailure: string;
    tryAgain: string;
    share: string;
    shareCopied: string;
    resetDay: string;
  };
}) {
  const [stage, setStage] = useState(1);
  const [payload, setPayload] = useState<Payload | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [attempts, setAttempts] = useState(0);
  const [choice, setChoice] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [recap, setRecap] = useState(true);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [shareNotice, setShareNotice] = useState("");

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`kurio-rumo:${language}`) || "null");
      if (saved?.stage >= 1 && saved.stage <= 5) setStage(saved.stage);
      if (Array.isArray(saved?.history)) setHistory(saved.history);
    } catch {
      // Local test progress is optional.
    }
  }, [language]);

  useEffect(() => {
    setLoading(true);
    setPayload(null);
    setResult(null);
    setChoice("");
    setAttempts(0);
    setRecap(true);
    void fetch("/api/rumo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "start", locale: language, stage }),
    })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "Não foi possível iniciar o Rumo.");
        setStage(data.stage);
        if (Array.isArray(data.history) && data.history.length) setHistory((current) => current.length ? current : data.history);
        setPayload(data);
      })
      .catch((error) => setNotice(error instanceof Error ? error.message : "Não foi possível iniciar o Rumo."))
      .finally(() => setLoading(false));
  }, [language, stage]);

  function begin() {
    setNotice("");
    setRecap(false);
  }

  async function submit() {
    if (!payload || !choice || busy || result?.ended) return;
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/rumo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "guess", locale: language, stage, choice, attempts }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Não foi possível registrar a resposta.");
      setAttempts(data.attempt);
      setResult(data);
      if (!data.ended) setNotice(labels.wrong);
      if (data.ended) {
        const nextHistory = [...history.filter((item) => item.stage !== stage), {
          stage,
          points: Number(data.points) || 0,
          correct: Boolean(data.correct),
          clue: data.clue || "",
        }];
        setHistory(nextHistory);
        localStorage.setItem(`kurio-rumo:${language}`, JSON.stringify({ stage, history: nextHistory }));
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível registrar a resposta.");
    } finally {
      setBusy(false);
    }
  }

  function nextStage() {
    if (!payload || stage >= 5) return;
    setStage(stage + 1);
  }

  function resetDay() {
    const nextHistory = history.filter((item) => item.stage !== stage);
    setHistory(nextHistory);
    setAttempts(0);
    setChoice("");
    setResult(null);
    setNotice("");
    setRecap(true);
    localStorage.setItem(`kurio-rumo:${language}`, JSON.stringify({ stage, history: nextHistory }));
  }

  async function share() {
    if (!result) return;
    const squares = Array.from({ length: 5 }, (_, index) => {
      const item = history.find((entry) => entry.stage === index + 1);
      return item?.correct ? "🟩" : item ? "🟥" : "⬛";
    }).join("");
    try {
      await navigator.clipboard?.writeText(`✦ R U M O\n${payload?.chapter.title}\n\n${squares}\n\n${result.points}/100 pontos`);
      setShareNotice(labels.shareCopied);
    } catch {
      setShareNotice(labels.share);
    }
  }

  if (loading) return <section className="rumo-game"><div className="rumo-loading" role="status" aria-label="Carregando Rumo" /></section>;
  if (!payload) return <section className="rumo-game"><p className="notice error-notice">{notice}</p></section>;

  const completed = new Set(history.filter((item) => item.correct).map((item) => item.stage));
  const points = history.reduce((total, item) => total + item.points, 0) + (result?.ended && !history.some((item) => item.stage === stage) ? result.points : 0);

  return (
    <section className="rumo-game">
      <button className="back-button" onClick={onBack}><ArrowRight size={17} className="back-icon" />{labels.back}</button>
      <header className="rumo-header">
        <span className="eyebrow">RUMO · {payload.chapter.title}</span>
        <h1>{payload.chapter.title}</h1>
        <p>{payload.chapter.subtitle}</p>
      </header>
      <div className="rumo-progress" aria-label={`${labels.progress}: ${completed.size} de 5`}>
        {Array.from({ length: 5 }, (_, index) => {
          const number = index + 1;
          const done = completed.has(number);
          const current = number === stage;
          return <span className={`${done ? "done" : ""} ${current ? "current" : ""}`} key={number}>{done ? <Check size={14} /> : current ? number : <LockKeyhole size={12} />}</span>;
        })}
      </div>
      <div className="rumo-illustration-card">
        <RumoIllustrationView illustration={payload.illustration} day={Math.max(stage, completed.size)} />
        <div className="rumo-illustration-caption"><span>{labels.progress}</span><strong>{completed.size}/5</strong><span>{points} pts</span></div>
      </div>
      {recap && (
        <section className="rumo-recap">
          <span className="eyebrow">{labels.recap}</span>
          <div className="rumo-recap-heading"><div><h2>{history.length ? `${labels.discovered}: ${history.length}/5` : labels.today}</h2><span className="rumo-kind">{payload.day.kind}</span></div>{payload.testMode && <button className="rumo-reset" onClick={resetDay}><RotateCcw size={14} />{labels.resetDay}</button>}</div>
          {history.length > 0 ? <div className="rumo-clues">{history.map((item) => <p key={item.stage}><strong>{item.stage}.</strong> {item.clue}</p>)}</div> : <p>{payload.day.story}</p>}
          <button className="primary-button" onClick={begin}>{labels.continue}<ArrowRight size={18} /></button>
        </section>
      )}
      {!recap && !result?.ended && (
        <section className="rumo-challenge">
          <span className="eyebrow">{labels.today} · {stage}/5 · {payload.day.kind}</span>
          <h2>{payload.day.title}</h2>
          <p className="rumo-story">{payload.day.story}</p>
          <p className="rumo-clue"><strong>{payload.day.clue}</strong></p>
          <h3>{payload.day.question}</h3>
          <div className="rumo-options">{payload.day.options.map((option) => <button key={option.id} className={choice === option.id ? "selected" : ""} onClick={() => setChoice(option.id)} disabled={busy}><span>{option.id.toUpperCase()}</span>{option.label}</button>)}</div>
          <p className="rumo-attempts">{labels.attempts}: {attempts}/5</p>
          <button className="primary-button" onClick={() => void submit()} disabled={!choice || busy}>{busy ? "..." : labels.confirm}<ArrowRight size={18} /></button>
          {notice && <p className="notice error-notice" role="status">{notice}</p>}
        </section>
      )}
      {!recap && result?.ended && (
        <section className={`rumo-result ${result.correct ? "success" : ""}`}>
          <span className="eyebrow">{result.final ? labels.final : payload.day.title}</span>
          <h2>{result.final ? (result.correct ? labels.finalSuccess : labels.finalFailure) : (result.correct ? labels.correct : labels.tryAgain)}</h2>
          <strong className="rumo-points">{result.points}/100</strong>
          <p>{result.explanation}</p>
          {result.correctOption && <p className="rumo-answer"><strong>{labels.answer}:</strong> {result.correctOption.label}</p>}
          <div className="rumo-result-actions"><button className="share-button" onClick={() => void share()}><Share2 size={18} />{labels.share}</button>{stage < 5 && <button className="secondary-button" onClick={nextStage}>{labels.next}<ArrowRight size={17} /></button>}<button className="secondary-button" onClick={onBack}>{labels.back}</button></div>
          {shareNotice && <p className="notice" role="status">{shareNotice}</p>}
        </section>
      )}
      {notice && !recap && !result?.ended && <p className="notice error-notice">{notice}</p>}
      {payload.testMode && <p className="rumo-test-note"><RotateCcw size={13} /> Modo de teste: a próxima etapa fica disponível após a conclusão.</p>}
    </section>
  );
}
