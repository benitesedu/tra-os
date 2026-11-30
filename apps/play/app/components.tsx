import {
  ArrowRight,
  CalendarDays,
  Check,
  CircleHelp,
  Flame,
  History,
  Home,
  LockKeyhole,
  Minus,
  Settings,
  Share2,
  Trophy,
  UserRound,
  WandSparkles,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { DrawingView } from "../../../packages/drawing-engine";
import type { Drawing } from "../../../packages/drawing-schema";
import type {
  GameDefinition,
  PlatformLanguage,
} from "../../../packages/platform";

export function AppHeader({
  onHelp,
  onSettings,
  helpLabel,
  settingsLabel,
  tagline,
}: {
  onHelp: () => void;
  onSettings: () => void;
  helpLabel: string;
  settingsLabel: string;
  tagline: string;
}) {
  return (
    <header className="app-header">
      <div className="brand">
        <img src="/kurio/kurio.svg" alt="Kurio" />
        <div>
          <strong>KURIO</strong>
          <small>{tagline}</small>
        </div>
      </div>
      <div className="header-actions">
        <button className="icon-button" onClick={onHelp} aria-label={helpLabel}>
          <CircleHelp size={20} strokeWidth={1.8} />
        </button>
        <button
          className="icon-button"
          onClick={onSettings}
          aria-label={settingsLabel}
        >
          <Settings size={20} strokeWidth={1.8} />
        </button>
      </div>
    </header>
  );
}

export function HomeSkeleton() {
  return (
    <section
      className="home-skeleton"
      aria-label="Carregando tela inicial"
      aria-busy="true"
    >
      <div className="skeleton-home-header">
        <div>
          <span className="skeleton-line skeleton-date" />
          <span className="skeleton-line skeleton-title" />
          <span className="skeleton-line skeleton-subtitle" />
          <span className="skeleton-line skeleton-meta" />
        </div>
        <span className="skeleton-streak" />
      </div>
      <div className="skeleton-block skeleton-week" />
      <span className="skeleton-line skeleton-section-title" />
      <div className="skeleton-games">
        <span className="skeleton-block" />
        <span className="skeleton-block" />
      </div>
      <div className="skeleton-stats">
        <span className="skeleton-block" />
        <span className="skeleton-block" />
        <span className="skeleton-block" />
      </div>
    </section>
  );
}

export function GameCard({
  game,
  status,
  progress,
  onClick,
  comingSoonLabel,
}: {
  game: GameDefinition;
  status: string;
  progress: string;
  onClick: () => void;
  comingSoonLabel: string;
}) {
  return (
    <button
      className="game-card"
      style={{ "--game-color": game.color } as CSSProperties}
      onClick={onClick}
      aria-label={`${game.name}: ${status}`}
    >
      <img src={game.asset} alt="" />
      <div className="game-card-copy">
        <strong>{game.name}</strong>
        <p>{game.description}</p>
        <small>
          {game.enabled && game.playable ? progress : comingSoonLabel}
        </small>
      </div>
      <ArrowRight size={17} />
    </button>
  );
}

export function GameLanguageSelector({
  game,
  languages,
  selected,
  onSelect,
  onBack,
  labels,
}: {
  game: GameDefinition;
  languages: {
    code: PlatformLanguage;
    name: string;
    status: string;
    score: number;
    action: string;
    finished?: boolean;
  }[];
  selected: PlatformLanguage;
  onSelect: (language: PlatformLanguage) => void;
  onBack: () => void;
  labels: {
    back: string;
    gameLanguages: string;
    score: string;
    progress: string;
  };
}) {
  const finished = languages.filter((language) => language.finished).length;
  return (
    <section className="game-selector">
      <button className="back-button" onClick={onBack}>
        <ArrowRight size={17} className="back-icon" />
        {labels.back}
      </button>
      <div
        className="game-selector-hero"
        style={{ "--game-color": game.color } as CSSProperties}
      >
        <img src={game.asset} alt="" />
        <h1>{game.name}</h1>
        <p>{game.description}</p>
      </div>
      <div className="game-selector-summary">
        <span>
          {labels.progress}: {finished}/{languages.length}
        </span>
        <span>
          {labels.score}:{" "}
          {languages.reduce((total, item) => total + item.score, 0)}
        </span>
      </div>
      <h2>{labels.gameLanguages}</h2>
      <div className="game-language-list">
        {languages.map((language) => (
          <button
            className={`game-language ${selected === language.code ? "selected" : ""}`}
            key={language.code}
            disabled={!game.playable || !game.enabled}
            onClick={() => onSelect(language.code)}
          >
            <span>
              <strong>{language.name}</strong>
              <small>{language.status}</small>
            </span>
            <span className="game-language-action">
              {language.action}
              {game.playable && game.enabled && <ArrowRight size={17} />}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

type LexoLetterStatus = "correct" | "present" | "absent" | "empty";

function statusSquare(status: LexoLetterStatus) {
  return status === "correct" ? "🟩" : status === "present" ? "🟨" : "⬛";
}

function nextEmptyColumn(line: string[], start: number) {
  let column = start;
  while (column < line.length && line[column]) column += 1;
  return column;
}

function previousFilledColumn(line: string[], start: number) {
  let column = start;
  while (column > 0 && !line[column]) column -= 1;
  return line[column] ? column : -1;
}

function WordBoard({
  board,
  statuses,
  row,
  column,
  className = "lexo-board",
  style,
  selectable = true,
  onSelect,
}: {
  board: string[][];
  statuses: LexoLetterStatus[][];
  row: number;
  column: number;
  className?: string;
  style?: CSSProperties;
  selectable?: boolean;
  onSelect: (column: number) => void;
}) {
  return (
    <div className={className} style={style}>
      {board.map((letters, rowIndex) => (
        <div className="lexo-row" key={rowIndex}>
          {letters.map((letter, columnIndex) => {
            const active =
              selectable && rowIndex === row && columnIndex === column;
            const canSelect = selectable && rowIndex === row;
            return (
              <span
                className={`lexo-cell ${statuses[rowIndex]?.[columnIndex] || "empty"}${active ? " active" : ""}`}
                role={canSelect ? "button" : undefined}
                tabIndex={canSelect ? 0 : -1}
                onClick={() => canSelect && onSelect(columnIndex)}
                onKeyDown={(event) => {
                  if (
                    canSelect &&
                    (event.key === "Enter" || event.key === " ")
                  ) {
                    event.preventDefault();
                    onSelect(columnIndex);
                  }
                }}
                key={columnIndex}
              >
                {letter}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function GameLoadingSkeleton({
  boards,
  rows,
  columns,
}: {
  boards: number;
  rows: number;
  columns: number;
}) {
  return (
    <div className={`game-loading-skeleton${boards > 1 ? " double" : ""}`}>
      {Array.from({ length: boards }, (_, boardIndex) => (
        <div className="game-loading-board" key={boardIndex}>
          {Array.from({ length: rows }, (_, rowIndex) => (
            <div
              className="game-loading-row"
              key={rowIndex}
              style={{ "--lexo-columns": columns } as CSSProperties}
            >
              {Array.from({ length: columns }, (_, columnIndex) => (
                <span key={columnIndex} />
              ))}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function LexoGame({
  language,
  onBack,
  onFinished,
  challenge,
  shareCopiedLabel,
}: {
  language: PlatformLanguage;
  onBack: () => void;
  onFinished?: () => void;
  challenge: string;
  shareCopiedLabel: string;
}) {
  const [wordLength, setWordLength] = useState(5);
  const [board, setBoard] = useState<string[][]>(() =>
    Array.from({ length: 6 }, () => Array(5).fill("")),
  );
  const [statuses, setStatuses] = useState<LexoLetterStatus[][]>(() =>
    Array.from({ length: 6 }, () => Array(5).fill("empty")),
  );
  const [row, setRow] = useState(0);
  const [column, setColumn] = useState(0);
  const [keyboard, setKeyboard] = useState<Record<string, LexoLetterStatus>>(
    {},
  );
  const [busy, setBusy] = useState(true);
  const [loading, setLoading] = useState(true);
  const [finished, setFinished] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [points, setPoints] = useState(0);
  const [definition, setDefinition] = useState<string | null>(null);
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [shareNotice, setShareNotice] = useState("");

  useEffect(() => {
    setLoading(true);
    setFinished(false);
    setAnswer(null);
    setDefinition(null);
    setTranslations({});
    void fetch("/api/lexo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "start", locale: language }),
    })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok)
          throw new Error(data.error || "Não foi possível iniciar o Lexo.");
        const length = Number(data.wordLength) || 5;
        setWordLength(length);
        setBoard(Array.from({ length: 6 }, () => Array(length).fill("")));
        setStatuses(
          Array.from({ length: 6 }, () => Array(length).fill("empty")),
        );
        let saved = data.completed ? data : null;
        if (!saved) {
          try {
            saved = JSON.parse(
              localStorage.getItem(`kurio-lexo-result:${language}:${data.day}`) || "null",
            );
          } catch {
            saved = null;
          }
        }
        if (saved?.finished || saved?.completed) {
          setFinished(true);
          setPoints(Number(saved.points) || 0);
          setAnswer(saved.answer || null);
          setDefinition(saved.definition || null);
          setTranslations(saved.translations || {});
        }
      })
      .catch((cause) =>
        setNotice(
          cause instanceof Error
            ? cause.message
            : "Não foi possível iniciar o Lexo.",
        ),
      )
      .finally(() => {
        setBusy(false);
        setLoading(false);
      });
  }, [language]);

  function updateKeyboard(guess: string, result: LexoLetterStatus[]) {
    const priority = { empty: 0, absent: 1, present: 2, correct: 3 };
    setKeyboard((old) => {
      const next = { ...old };
      [...guess].forEach((letter, index) => {
        if (priority[result[index]] > priority[next[letter] || "empty"])
          next[letter] = result[index];
      });
      return next;
    });
  }

  async function submit() {
    if (busy || finished || row >= 6 || board[row].some((letter) => !letter))
      return;
    const guess = board[row].join("");
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/lexo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "guess",
          locale: language,
          guess,
          attempts: row,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(data.error || "Não foi possível enviar a palavra.");
      const result = data.statuses as LexoLetterStatus[];
      const canonicalGuess =
        typeof data.guess === "string" ? data.guess.toLocaleUpperCase() : guess;
      setBoard((old) =>
        old.map((line, index) => (index === row ? [...canonicalGuess] : line)),
      );
      setStatuses((old) =>
        old.map((item, index) => (index === row ? result : item)),
      );
      updateKeyboard(guess, result);
      if (data.won || data.failed) {
        setFinished(true);
        setPoints(Number(data.points) || 0);
        setAnswer(data.answer || null);
        setDefinition(data.definition || null);
        setTranslations(data.translations || {});
        try {
          localStorage.setItem(
            `kurio-lexo-result:${language}:${data.day}`,
            JSON.stringify({
              finished: true,
              points: data.points,
              answer: data.answer,
              definition: data.definition,
              translations: data.translations,
            }),
          );
        } catch {
          // Local result persistence is optional.
        }
        onFinished?.();
      } else {
        setRow((old) => old + 1);
        setColumn(0);
      }
    } catch (cause) {
      setNotice(
        cause instanceof Error
          ? cause.message
          : "Não foi possível enviar a palavra.",
      );
    } finally {
      setBusy(false);
    }
  }

  function press(key: string) {
    if (busy || finished) return;
    if (key === "ENTER") {
      void submit();
      return;
    }
    if (key === "BACKSPACE") {
      setBoard((old) =>
        old.map((letters, index) => {
          if (index !== row) return letters;
          const next = [...letters];
          const target = next[column]
            ? column
            : previousFilledColumn(next, column - 1);
          if (target < 0) return next;
          next[target] = "";
          setColumn(target);
          return next;
        }),
      );
      return;
    }
    if (!/^\p{L}$/u.test(key) || column >= wordLength) return;
    setBoard((old) =>
      old.map((letters, index) =>
        index === row
          ? letters.map((letter, position) =>
              position === column ? key : letter,
            )
          : letters,
      ),
    );
    setColumn(nextEmptyColumn(board[row], column + 1));
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Backspace") {
        event.preventDefault();
        press("BACKSPACE");
      } else if (event.key === "Enter") {
        event.preventDefault();
        press("ENTER");
      } else if (event.key.length === 1) press(event.key.toLocaleUpperCase());
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const keyRows = [
    ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
    ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
    ["Z", "X", "C", "V", "B", "N", "M"],
  ];
  const translationRows = [
    ["pt-BR", "🇧🇷 Português"],
    ["en", "🇺🇸 Inglês"],
    ["es", "🇪🇸 Espanhol"],
    ["fr", "🇫🇷 Francês"],
  ];
  const selectedTranslation = language === "pt" ? "pt-BR" : language;
  async function shareResult() {
    if (!answer) return;
    const attemptCount = Math.min(row + 1, 6);
    const mapping = statuses
      .slice(0, attemptCount)
      .map((line) => line.map(statusSquare).join(""))
      .join("\n");
    const text = `✦ L E X O\nDesafio ${challenge} · ${language.toUpperCase()}\n\n🎯 ${answer ? "Palavra descoberta!" : "Palavra não descoberta!"}\n\nTentativas: ${attemptCount}/6\n${mapping}\n\n🏆 ${points}/100 pontos\n\nVocê consegue superar meu resultado?`;
    try {
      await navigator.clipboard?.writeText(text);
      setShareNotice(shareCopiedLabel);
    } catch {
      // Sharing can be cancelled by the user.
    }
  }
  return (
    <section className="lexo-game">
      <button className="back-button" onClick={onBack}>
        <ArrowRight size={17} className="back-icon" />
        Voltar
      </button>
      <header className="lexo-game-header">
        <span className="eyebrow">LEXO · {language.toUpperCase()}</span>
        <h1>Descubra a palavra</h1>
      </header>
      {loading ? (
        <GameLoadingSkeleton boards={1} rows={6} columns={wordLength} />
      ) : (
        <>
          {!finished && (
            <WordBoard
              className="lexo-board"
              board={board}
              statuses={statuses}
              row={row}
              column={column}
              style={{ "--lexo-columns": wordLength } as CSSProperties}
              onSelect={setColumn}
            />
          )}
          {finished && (
        <div
          className={`lexo-result-card ${answer ? "won" : ""}`}
          role="status"
        >
          <span className="eyebrow">KURIO / LEXO</span>
          {answer && (
            <div className="lexo-answer">
              {[...answer].map((letter, index) => (
                <span key={`${letter}-${index}`}>{letter}</span>
              ))}
            </div>
          )}
          <h2>{answer ? "Mais uma descoberta!" : "Fim de jogo."}</h2>
          <p className="result-points">{points} pontos</p>
          {definition && (
            <div className="lexo-meaning">
              <strong>Significado</strong>
              <p>{definition}</p>
            </div>
          )}
          {answer && (
            <div className="lexo-translations">
              {translationRows.map(([key, label]) => (
                <div
                  className={key === selectedTranslation ? "selected" : ""}
                  key={key}
                >
                  <span>{label}</span>
                  <strong>{translations[key] || "—"}</strong>
                </div>
              ))}
            </div>
          )}
          <div className="elos-result-actions">
            <button className="share-button" onClick={() => void shareResult()}>
              <Share2 size={19} strokeWidth={2} />
              Compartilhar
            </button>
           <button className="secondary-button" onClick={onBack}>
             Voltar aos jogos
           </button>
          </div>
          {shareNotice && <p className="notice" role="status">{shareNotice}</p>}
         </div>
      )}
      {!finished && (
        <div className="lexo-keyboard" aria-label="Teclado do Lexo">
          {keyRows.map((keys, rowIndex) => (
            <div className="lexo-keyboard-row" key={rowIndex}>
              {keys.map((key) => (
                <button
                  className={`lexo-key ${keyboard[key] || ""}`}
                  key={key}
                  onClick={() => press(key)}
                >
                  {key}
                </button>
              ))}
              {rowIndex === 1 && (
                <button
                  className="lexo-key lexo-key-wide"
                  onClick={() => press("BACKSPACE")}
                  aria-label="Apagar"
                >
                  ⌫
                </button>
              )}
              {rowIndex === 2 && (
                <button
                  className="lexo-key lexo-key-enter"
                  onClick={() => press("ENTER")}
                >
                  ENTER
                </button>
              )}
            </div>
          ))}
          </div>
      )}
        </>
      )}
      {notice && (
        <p className="notice error-notice" role="alert">
          {notice}
        </p>
      )}
    </section>
  );
}

export function ElosGame({
  language,
  onBack,
  onFinished,
  challenge,
  shareCopiedLabel,
}: {
  language: PlatformLanguage;
  onBack: () => void;
  onFinished: () => void;
  challenge: string;
  shareCopiedLabel: string;
}) {
  const [wordLength, setWordLength] = useState(5);
  const [board, setBoard] = useState<[string[][], string[][]]>(() => [
    Array.from({ length: 7 }, () => Array(5).fill("")),
    Array.from({ length: 7 }, () => Array(5).fill("")),
  ]);
  const [statuses, setStatuses] = useState<
    [LexoLetterStatus[][], LexoLetterStatus[][]]
  >(() => [
    Array.from({ length: 7 }, () => Array(5).fill("empty")),
    Array.from({ length: 7 }, () => Array(5).fill("empty")),
  ]);
  const [row, setRow] = useState(0);
  const [column, setColumn] = useState(0);
  const [keyboard, setKeyboard] = useState<
    Record<string, { left: LexoLetterStatus; right: LexoLetterStatus }>
  >({});
  const [busy, setBusy] = useState(true);
  const [loading, setLoading] = useState(true);
  const [finished, setFinished] = useState(false);
  const [won, setWon] = useState(false);
  const [points, setPoints] = useState(0);
  const [solved, setSolved] = useState<[boolean, boolean]>([false, false]);
  const [details, setDetails] = useState<
    | {
        answer: string;
        definition: string;
        translations: Record<string, string>;
      }[]
    | null
  >(null);
  const [notice, setNotice] = useState("");
  const [shareNotice, setShareNotice] = useState("");

  useEffect(() => {
    setLoading(true);
    setFinished(false);
    setWon(false);
    setPoints(0);
    setDetails(null);
    void fetch("/api/elos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "start", locale: language }),
    })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok)
          throw new Error(data.error || "Não foi possível iniciar o Elos.");
        const length = Number(data.wordLength) || 5;
        setWordLength(length);
        setBoard([
           Array.from({ length: 7 }, () => Array(length).fill("")),
           Array.from({ length: 7 }, () => Array(length).fill("")),
        ]);
        setStatuses([
           Array.from({ length: 7 }, () => Array(length).fill("empty")),
           Array.from({ length: 7 }, () => Array(length).fill("empty")),
        ]);
        let saved = data.completed ? data : null;
        if (!saved) {
          try {
            saved = JSON.parse(
              localStorage.getItem(`kurio-elos-result:${language}:${data.day}`) || "null",
            );
          } catch {
            saved = null;
          }
        }
        if (saved?.finished || saved?.completed) {
          setFinished(true);
          setWon(Boolean(saved.won));
          setPoints(Number(saved.points) || 0);
          setDetails(saved.details || null);
        }
      })
      .catch((cause) =>
        setNotice(
          cause instanceof Error
            ? cause.message
            : "Não foi possível iniciar o Elos.",
        ),
      )
      .finally(() => {
        setBusy(false);
        setLoading(false);
      });
  }, [language]);

  function updateKeyboard(
    guesses: [string, string],
    result: [LexoLetterStatus[], LexoLetterStatus[]],
  ) {
    const priority = { empty: 0, absent: 1, present: 2, correct: 3 };
    setKeyboard((old) => {
      const next = { ...old };
      guesses.forEach((guess, boardIndex) =>
        [...guess].forEach((letter, index) => {
          const state = next[letter] || { left: "empty", right: "empty" };
          const key = boardIndex === 0 ? "left" : "right";
          if (priority[result[boardIndex][index]] > priority[state[key]])
            next[letter] = { ...state, [key]: result[boardIndex][index] };
        }),
      );
      return next;
    });
  }

  async function submit() {
    if (
      busy ||
      finished ||
       row >= 7 ||
      (!solved[0] && board[0][row].some((letter) => !letter)) ||
      (!solved[1] && board[1][row].some((letter) => !letter))
    )
      return;
    const activeBoard = solved[0] ? 1 : 0;
    const guess = board[activeBoard][row].join("");
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/elos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "guess",
          locale: language,
          guess,
          attempts: row,
          solved,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(data.error || "Não foi possível enviar as palavras.");
      const result = data.statuses as [LexoLetterStatus[], LexoLetterStatus[]];
      const canonicalGuess =
        typeof data.guess === "string" ? data.guess.toLocaleUpperCase() : guess;
      setBoard(
        (old) =>
          old.map((lines, boardIndex) =>
            solved[boardIndex]
              ? lines
              : lines.map((line, index) =>
                  index === row ? [...canonicalGuess] : line,
                ),
          ) as [string[][], string[][]],
      );
      setStatuses((old) => [
        old[0].map((item, index) =>
          index === row && !solved[0] ? result[0] : item,
        ),
        old[1].map((item, index) =>
          index === row && !solved[1] ? result[1] : item,
        ),
      ]);
      updateKeyboard([solved[0] ? "" : guess, solved[1] ? "" : guess], result);
      const nextSolved = (data.solved || [
        solved[0] || result[0].every((status) => status === "correct"),
        solved[1] || result[1].every((status) => status === "correct"),
      ]) as [boolean, boolean];
      setSolved(nextSolved);
      if (data.won || data.failed) {
        setFinished(true);
        setWon(Boolean(data.won));
        setPoints(Number(data.points) || 0);
        setDetails(data.details || null);
        try {
          localStorage.setItem(
            `kurio-elos-result:${language}:${data.day}`,
            JSON.stringify({
              finished: true,
              won: data.won,
              points: data.points,
              details: data.details,
            }),
          );
        } catch {
          // Local result persistence is optional.
        }
        onFinished();
      } else {
        setRow((old) => old + 1);
        setColumn(0);
      }
    } catch (cause) {
      setNotice(
        cause instanceof Error
          ? cause.message
          : "Não foi possível enviar as palavras.",
      );
    } finally {
      setBusy(false);
    }
  }

  function press(key: string) {
    if (busy || finished) return;
    if (key === "ENTER") {
      void submit();
      return;
    }
    if (key === "BACKSPACE") {
      const activeBoard = solved[0] ? 1 : 0;
      const target = board[activeBoard][row][column]
        ? column
        : previousFilledColumn(board[activeBoard][row], column - 1);
      if (target < 0) return;
      setBoard(
        (old) =>
          old.map((lines, boardIndex) =>
            solved[boardIndex]
              ? lines
              : lines.map((line, index) =>
                  index === row
                    ? line.map((letter, position) =>
                        position === target ? "" : letter,
                      )
                    : line,
                ),
          ) as [string[][], string[][]],
      );
      setColumn(target);
      return;
    }
    if (!/^\p{L}$/u.test(key) || column >= wordLength) return;
    setBoard(
      (old) =>
        old.map((lines, boardIndex) =>
          solved[boardIndex]
            ? lines
            : lines.map((line, index) =>
                index === row
                  ? line.map((letter, position) =>
                      position === column ? key : letter,
                    )
                  : line,
              ),
        ) as [string[][], string[][]],
    );
    const activeBoard = solved[0] ? 1 : 0;
    setColumn(nextEmptyColumn(board[activeBoard][row], column + 1));
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Backspace") {
        event.preventDefault();
        press("BACKSPACE");
      } else if (event.key === "Enter") {
        event.preventDefault();
        press("ENTER");
      } else if (event.key.length === 1) press(event.key.toLocaleUpperCase());
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const keyRows = [
    ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
    ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
    ["Z", "X", "C", "V", "B", "N", "M"],
  ];
  const keyColor = {
    empty: "#303038",
    absent: "#242329",
    present: "#d9b36c",
    correct: "#3aa99d",
  };
  const boardView = (boardIndex: 0 | 1) => (
    <WordBoard
      board={board[boardIndex]}
      statuses={statuses[boardIndex]}
      row={row}
      column={column}
      className={`elos-board${solved[boardIndex] ? " solved" : ""}`}
      selectable={!solved[boardIndex] && !busy && !finished}
      onSelect={setColumn}
      style={{ "--lexo-columns": wordLength } as CSSProperties}
    />
  );
  async function shareResult() {
    const attemptCount = Math.min(row + 1, 7);
    const mapping = [0, 1]
      .map(
        (boardIndex) =>
          `${boardIndex === 0 ? "Esquerda" : "Direita"}\n${statuses[boardIndex]
            .slice(0, attemptCount)
            .map((line) => line.map(statusSquare).join(""))
            .join("\n")}`,
      )
      .join("\n\n");
    const text = `✦ E L O S\nDesafio ${challenge} · ${language.toUpperCase()}\n\n🎯 ${won ? "Conexão encontrada!" : "Conexão não encontrada!"}\n\nTentativas: ${attemptCount}/7\n${mapping}\n\n🏆 ${points}/100 pontos\n\nVocê consegue superar meu resultado?`;
    try {
      await navigator.clipboard?.writeText(text);
      setShareNotice(shareCopiedLabel);
    } catch {
      // Clipboard access can be unavailable in restricted browsers.
    }
  }
  return (
    <section className="lexo-game elos-game">
      <button className="back-button" onClick={onBack}>
        <ArrowRight size={17} className="back-icon" />
        Voltar
      </button>
      <header className="lexo-game-header">
        <span className="eyebrow">ELOS · {language.toUpperCase()}</span>
        <h1>Descubra as palavras</h1>
      </header>
      {loading ? (
        <GameLoadingSkeleton boards={2} rows={7} columns={wordLength} />
      ) : <>
       {!finished && (
         <div
           className="elos-boards"
           style={{ "--lexo-columns": wordLength } as CSSProperties}
           aria-label="Tabuleiros do Elos"
         >
          {boardView(0)}
          {boardView(1)}
         </div>
       )}
      {finished && (
        <div className={`lexo-result-card ${won ? "won" : ""}`} role="status">
          <span className="eyebrow">KURIO / ELOS</span>
          <h2>{won ? "Mais uma conexão!" : "Fim de jogo."}</h2>
          <p className="result-points">{points} pontos</p>
          <div className="elos-results">
            {details?.map((detail, index) => (
              <div className="elos-detail" key={detail.answer}>
                <strong>{index === 0 ? "Esquerda" : "Direita"}</strong>
                <div className="lexo-answer">
                  {[...detail.answer].map((letter, letterIndex) => (
                    <span key={`${letter}-${letterIndex}`}>{letter}</span>
                  ))}
                </div>
                <p>{detail.definition}</p>
                <div className="timeline-words">
                  <span>PT: {detail.translations["pt-BR"] || "—"}</span>
                  <span>EN: {detail.translations.en || "—"}</span>
                  <span>ES: {detail.translations.es || "—"}</span>
                  <span>FR: {detail.translations.fr || "—"}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="elos-result-actions">
            <button className="share-button" onClick={() => void shareResult()}>
              <Share2 size={19} strokeWidth={2} />
              Compartilhar
            </button>
            <button className="secondary-button" onClick={onBack}>
              Voltar aos jogos
            </button>
          </div>
          {shareNotice && <p className="notice" role="status">{shareNotice}</p>}
        </div>
      )}
      {!finished && <div className="lexo-keyboard" aria-label="Teclado do Elos">
        {keyRows.map((keys, rowIndex) => (
          <div className="lexo-keyboard-row" key={rowIndex}>
            {keys.map((key) => {
              const state = keyboard[key];
              const split = state && state.left !== state.right;
              return (
                <button
                  className={`lexo-key elos-key ${split ? "split" : state?.left || ""}`}
                  style={
                    split
                      ? ({
                          "--elos-left": keyColor[state.left],
                          "--elos-right": keyColor[state.right],
                        } as CSSProperties)
                      : undefined
                  }
                  key={key}
                  onClick={() => press(key)}
                >
                  {key}
                </button>
              );
            })}
            {rowIndex === 1 && (
              <button
                className="lexo-key lexo-key-wide"
                onClick={() => press("BACKSPACE")}
                aria-label="Apagar"
              >
                ⌫
              </button>
            )}
            {rowIndex === 2 && (
              <button
                className="lexo-key lexo-key-enter"
                onClick={() => press("ENTER")}
              >
                ENTER
              </button>
            )}
          </div>
        ))}
      </div>}
      </>}
      {notice && (
        <p className="notice error-notice" role="alert">
          {notice}
        </p>
      )}
    </section>
  );
}

export function DailyChallengeHeader({
  date,
  title,
  subtitle,
  language,
  challenge,
  streak,
  labels,
}: {
  date: string;
  title: string;
  subtitle?: string;
  language: string;
  challenge: string;
  streak: number;
  labels: { daysFollowed: string };
}) {
  return (
    <div className={`daily-header ${subtitle ? "home-header" : ""}`}>
      <div className="daily-copy">
        <small>{date}</small>
        <h1>{title}</h1>
        {subtitle && <p className="daily-subtitle">{subtitle}</p>}
        <div className="daily-meta">
          <span>{language}</span>
          <span>{challenge}</span>
        </div>
      </div>
      <div
        className="streak-indicator"
        aria-label={`${streak} ${labels.daysFollowed}`}
      >
        <Flame size={16} />
        <strong>{streak}</strong>
        <small>{labels.daysFollowed}</small>
      </div>
    </div>
  );
}

export function ScoreIndicator({
  points,
  label,
}: {
  points: number;
  label: string;
}) {
  return (
    <div className="score-indicator">
      <small>{label}</small>
      <strong key={points}>{points}</strong>
      <span>/ 100</span>
    </div>
  );
}

export function AttemptsIndicator({
  errors,
  label,
}: {
  errors: number;
  label: string;
}) {
  return (
    <div className="attempts-indicator" aria-label={`${label}: ${errors}`}>
      <small>{label}</small>
      <div>
        {Array.from({ length: 7 }, (_, index) => (
          <span className={index < errors ? "has-error" : ""} key={index} />
        ))}
      </div>
    </div>
  );
}

export function LayerProgress({
  level,
  total = 5,
  label,
  progressiveLabel,
}: {
  level: number;
  total?: number;
  label: string;
  progressiveLabel: string;
}) {
  return (
    <div className="layer-progress">
      <div
        className="progress-track"
        style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: total }, (_, index) => (
          <span className={index < level ? "filled" : ""} key={index} />
        ))}
      </div>
      <div className="progress-caption">
        <span>
          {label} {level} de {total}
        </span>
        <span>{progressiveLabel}</span>
      </div>
    </div>
  );
}

export function DrawingCard({
  children,
  points,
  scoreLabel,
  errors,
  attemptsLabel,
  level,
  layerTotal = 5,
  layerLabel,
  progressiveLabel,
  hint,
  success = false,
}: {
  children: ReactNode;
  points: number;
  scoreLabel: string;
  errors: number;
  attemptsLabel: string;
  level: number;
  layerTotal?: number;
  layerLabel: string;
  progressiveLabel: string;
  hint: ReactNode;
  success?: boolean;
}) {
  return (
    <section
      className={`drawing-card ${success ? "drawing-card-success" : ""}`}
    >
      {success && (
        <div className="success-burst" aria-hidden="true">
          {Array.from({ length: 8 }, (_, index) => (
            <span
              key={index}
              style={{ "--angle": `${index * 45}deg` } as CSSProperties}
            />
          ))}
        </div>
      )}
      <div className="card-metrics">
        <ScoreIndicator points={points} label={scoreLabel} />
        <AttemptsIndicator errors={errors} label={attemptsLabel} />
      </div>
      {children}
      <LayerProgress
        level={level}
        total={layerTotal}
        label={layerLabel}
        progressiveLabel={progressiveLabel}
      />
      {hint && (
        <>
          <div className="card-divider" />
          {hint}
        </>
      )}
    </section>
  );
}

export function DrawingLoading() {
  return (
    <div
      className="drawing-loading"
      aria-label="Carregando desenho"
      role="status"
    >
      <span />
      <span />
      <span />
    </div>
  );
}

export function AnswerInput({
  value,
  onChange,
  onSubmit,
  disabled,
  label,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled: boolean;
  label: string;
  placeholder: string;
}) {
  return (
    <div className="answer-field">
      <label className="sr-only" htmlFor="answer-input">
        {label}
      </label>
      <input
        id="answer-input"
        className="answer-input"
        value={value}
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") onSubmit();
        }}
        disabled={disabled}
      />
    </div>
  );
}

export function PrimaryButton({
  onClick,
  disabled,
  children,
}: {
  onClick: () => void;
  disabled: boolean;
  children: string;
}) {
  return (
    <button className="primary-button" onClick={onClick} disabled={disabled}>
      {children}
      <ArrowRight size={18} strokeWidth={1.8} />
    </button>
  );
}

export function HintButton({
  onClick,
  disabled,
  allRevealed,
  label,
  disabledLabel,
  cost,
}: {
  onClick: () => void;
  disabled: boolean;
  allRevealed: boolean;
  label: string;
  disabledLabel: string;
  cost: string;
}) {
  return (
    <button className="hint-button" onClick={onClick} disabled={disabled}>
      <WandSparkles size={18} strokeWidth={1.8} />
      <span>{allRevealed ? disabledLabel : label}</span>
      {!allRevealed && <strong>{cost}</strong>}
    </button>
  );
}

export function GameResult({
  answer,
  points,
  answerLabel,
  pointsLabel,
  shareLabel,
  shareCopiedLabel,
  backLabel,
  onShare,
  onBack,
  showShare = true,
  won = false,
  successLabel = "",
  attempts,
  attemptsLabel,
  nextLanguage,
  nextLanguageLabel,
  onNextLanguage,
  exploreGamesLabel,
  onExploreGames,
}: {
  answer: string | null;
  points: number;
  answerLabel: string;
  pointsLabel: string;
  shareLabel: string;
  shareCopiedLabel?: string;
  backLabel: string;
  onShare: () => void;
  onBack: () => void;
  showShare?: boolean;
  won?: boolean;
  successLabel?: string;
  attempts?: number;
  attemptsLabel?: string;
  nextLanguage?: string | null;
  nextLanguageLabel?: string;
  onNextLanguage?: () => void;
  exploreGamesLabel?: string;
  onExploreGames?: () => void;
}) {
  const [shareNotice, setShareNotice] = useState("");
  return (
    <div
      className={`game-result ${won ? "game-result-success" : ""}`}
      aria-live={won ? "polite" : undefined}
    >
      {won && <strong className="success-label">{successLabel}</strong>}
      <p>
        {answerLabel}: <strong>{answer}</strong>
      </p>
      <strong className="result-points">
        {points} {pointsLabel}
      </strong>
      {attempts !== undefined && attemptsLabel && (
        <p className="result-attempts">
          {attemptsLabel}: <strong>{attempts}</strong>
        </p>
      )}
      <div className="game-result-actions">
        {showShare && (
          <button
            className="share-button"
            onClick={async () => {
              await onShare();
              setShareNotice(shareCopiedLabel || shareLabel);
            }}
          >
            <Share2 size={19} strokeWidth={2} />
            {shareLabel}
          </button>
        )}
        {nextLanguage && onNextLanguage && nextLanguageLabel && (
          <button className="secondary-button" onClick={onNextLanguage}>
            {nextLanguageLabel}: {nextLanguage}
          </button>
        )}
        {!nextLanguage && onExploreGames && exploreGamesLabel && (
          <button className="secondary-button" onClick={onExploreGames}>
            {exploreGamesLabel}
          </button>
        )}
        <button className="secondary-button" onClick={onBack}>
          {backLabel}
        </button>
      </div>
      {shareNotice && <p className="notice" role="status">{shareNotice}</p>}
    </div>
  );
}

export function AppNavigation({
  screen,
  onHome,
  onHistory,
  onRanking,
  onProfile,
  labels,
}: {
  screen: string;
  onHome: () => void;
  onHistory: () => void;
  onRanking: () => void;
  onProfile: () => void;
  labels: { home: string; history: string; ranking: string; profile: string };
}) {
  const items = [
    { key: "home", label: labels.home, icon: Home, action: onHome },
    { key: "history", label: labels.history, icon: History, action: onHistory },
    { key: "ranking", label: labels.ranking, icon: Trophy, action: onRanking },
    {
      key: "settings",
      label: labels.profile,
      icon: UserRound,
      action: onProfile,
    },
  ];
  return (
    <footer className="app-footer">
      <SupabaseStatus />
      <nav className="bottom-nav">
        {items.map(({ key, label, icon: Icon, action }) => (
          <button
            className={
              screen === key || (key === "home" && screen === "game")
                ? "active"
                : ""
            }
            onClick={action}
            key={key}
          >
            <Icon size={20} strokeWidth={1.7} />
            <span>{label}</span>
          </button>
          ))}
      </nav>
      <small className="last-updated">Atualizado em 30/11/2026 às 00:28</small>
    </footer>
  );
}

export function LanguageSelector({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  options: Record<string, string>;
  label: string;
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

type WeeklyStatus = "resolved" | "notResolved" | "notPlayed" | "future";
type WeeklyDay = {
  date: string;
  weekday: string;
  number: number;
  status: WeeklyStatus;
  current: boolean;
};

export function WeeklyProgressCalendar({
  days,
  range,
  completed,
  total,
  labels,
}: {
  days: WeeklyDay[];
  range: string;
  completed: number;
  total: number;
  labels: {
    title: string;
    completed: string;
    resolved: string;
    notResolved: string;
    notPlayed: string;
    future: string;
    current: string;
  };
}) {
  const statusIcon = {
    resolved: Check,
    notResolved: X,
    notPlayed: Minus,
    future: LockKeyhole,
  };
  return (
    <section className="weekly-card">
      <div className="section-heading">
        <div>
          <h2>{labels.title}</h2>
          <small>{range}</small>
        </div>
        <CalendarDays size={18} />
      </div>
      <div className="week-days">
        {days.map((day) => {
          const Icon = statusIcon[day.status];
          return (
            <div
              className={`week-day ${day.status} ${day.current ? "current" : ""}`}
              key={day.date}
              aria-label={`${day.weekday} ${day.number}: ${labels[day.status]}`}
            >
              <span>{day.weekday}</span>
              <strong>{day.number}</strong>
              <Icon size={13} />
            </div>
          );
        })}
      </div>
      <div className="week-summary">
        <span>
          {completed} / {total} {labels.completed}
        </span>
        <span>{Math.round((completed / Math.max(total, 1)) * 100)}%</span>
      </div>
      <div className="week-progress">
        <span style={{ width: `${(completed / Math.max(total, 1)) * 100}%` }} />
      </div>
    </section>
  );
}

export function DailyChallengeCard({
  actionLabel,
  onPlay,
  guestPlayLabel,
  onGuestPlay,
}: {
  actionLabel: string;
  onPlay: () => void;
  guestPlayLabel?: string;
  onGuestPlay?: () => void;
}) {
  return (
    <section className="daily-card daily-card-compact">
      <button className="primary-button" onClick={onPlay}>
        {actionLabel}
        <ArrowRight size={18} strokeWidth={1.8} />
      </button>
      {guestPlayLabel && onGuestPlay && (
        <button className="daily-guest-link" onClick={onGuestPlay}>
          {guestPlayLabel}
        </button>
      )}
    </section>
  );
}

export function PlayerStats({
  stats,
  labels,
}: {
  stats: { accuracy: number; points: number; streak: number };
  labels: { accuracy: string; points: string; streak: string };
}) {
  const items = [
    { value: `${stats.accuracy}%`, label: labels.accuracy, icon: Check },
    { value: stats.points, label: labels.points, icon: Trophy },
    { value: stats.streak, label: labels.streak, icon: Flame },
  ];
  return (
    <section className="stats-grid">
      {items.map(({ value, label, icon: Icon }) => (
        <div className="stat-card" key={label}>
          <Icon size={17} />
          <strong>{value}</strong>
          <small>{label}</small>
        </div>
      ))}
    </section>
  );
}

export function NavigationCard({
  icon: Icon,
  title,
  description,
  onClick,
}: {
  icon: typeof History;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button className="navigation-card" onClick={onClick}>
      <Icon size={19} />
      <span>
        <strong>{title}</strong>
        <small>{description}</small>
      </span>
      <ArrowRight size={17} />
    </button>
  );
}

export type AuthUser = {
  id: string;
  nickname: string;
  fullName: string;
  country: string;
};

export function SupabaseStatus() {
  const [status, setStatus] = useState<{
    configured: boolean;
    connected: boolean;
    message: string;
    code?: string | null;
    details?: string | null;
    hint?: string | null;
  } | null>(null);
  useEffect(() => {
    void fetch("/api/health/supabase")
      .then((response) => response.json())
      .then(setStatus)
      .catch(() =>
        setStatus({
          configured: false,
          connected: false,
          message: "Não foi possível consultar o status.",
        }),
      );
  }, []);
  if (!status)
    return (
      <div className="supabase-status pending">Verificando conexão...</div>
    );
  return (
    <div
      className={`supabase-status ${status.connected ? "connected" : "disconnected"}`}
    >
      <span aria-hidden="true" />{" "}
      <strong>
        {status.connected ? "Supabase conectado" : "Supabase não conectado"}
      </strong>
      <small>
        {status.message}
        {status.details ? ` ${status.details}` : ""}
        {status.hint ? ` ${status.hint}` : ""}
      </small>
    </div>
  );
}

export function AuthScreen({
  labels,
  startInRegister = false,
  onAuthenticated,
}: {
  labels: {
    title: string;
    login: string;
    register: string;
    nickname: string;
    fullName: string;
    country: string;
    password: string;
    submitLogin: string;
    submitRegister: string;
    switchToLogin: string;
    switchToRegister: string;
  };
  startInRegister?: boolean;
  onAuthenticated: (user: AuthUser) => void;
}) {
  const [registering, setRegistering] = useState(startInRegister);
  const [nickname, setNickname] = useState("");
  const [fullName, setFullName] = useState("");
  const [country, setCountry] = useState("BR");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: registering ? "register" : "login",
          nickname,
          fullName,
          country,
          password,
        }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Não foi possível entrar.");
      onAuthenticated(data.user);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Não foi possível entrar.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="simple-screen auth-screen">
      <h2>{labels.title}</h2>
      <div className="auth-tabs">
        <button
          className={!registering ? "active" : ""}
          onClick={() => setRegistering(false)}
          type="button"
        >
          {labels.login}
        </button>
        <button
          className={registering ? "active" : ""}
          onClick={() => setRegistering(true)}
          type="button"
        >
          {labels.register}
        </button>
      </div>
      <form onSubmit={submit}>
        <label>
          {labels.nickname}
          <input
            value={nickname}
            onChange={(event) =>
              setNickname(
                event.target.value.replace(/[^a-zA-Z0-9_]/g, "").toLowerCase(),
              )
            }
            autoComplete="username"
            maxLength={20}
            pattern="[a-zA-Z0-9_]{3,20}"
            required
          />
        </label>
        {registering && (
          <>
            <label>
              {labels.fullName}
              <input
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                autoComplete="name"
                required
              />
            </label>
            <label>
              {labels.country}
              <select
                value={country}
                onChange={(event) => setCountry(event.target.value)}
                autoComplete="country"
                required
              >
                <option value="BR">🇧🇷 Brasil</option>
                <option value="US">🇺🇸 Estados Unidos</option>
                <option value="ES">🇪🇸 Espanha</option>
                <option value="PT">🇵🇹 Portugal</option>
                <option value="AR">🇦🇷 Argentina</option>
                <option value="MX">🇲🇽 México</option>
                <option value="XX">🌎 Outro país</option>
              </select>
            </label>
          </>
        )}
        <label>
          {labels.password}
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete={registering ? "new-password" : "current-password"}
            minLength={4}
            required
          />
        </label>
        {error && (
          <p className="notice error-notice" role="alert">
            {error}
          </p>
        )}
        <button className="primary-button auth-submit" disabled={busy}>
          {registering ? labels.submitRegister : labels.submitLogin}
          <ArrowRight size={18} />
        </button>
      </form>
      <button
        className="auth-switch"
        onClick={() => setRegistering((value) => !value)}
        type="button"
      >
        {registering ? labels.switchToLogin : labels.switchToRegister}
      </button>
    </section>
  );
}

export function RankingPanel({
  labels,
  country,
  language,
}: {
  labels: {
    overall: string;
    international: string;
    national: string;
    language: string;
    login: string;
    empty: string;
  };
  country: string;
  language: string;
}) {
  const [scope, setScope] = useState("overall");
  const [entries, setEntries] = useState<
    { rank: number; nickname: string; points: number; games: number }[]
  >([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const names: Record<string, string> = {
    overall: labels.overall,
    international: labels.international,
    national: labels.national,
    language: labels.language,
  };

  useEffect(() => {
    setLoading(true);
    setError("");
    void fetch(
      `/api/ranking?scope=${scope}&language=${language}&country=${country}`,
    )
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        setEntries(data.entries || []);
      })
      .catch((cause) =>
        setError(cause instanceof Error ? cause.message : labels.login),
      )
      .finally(() => setLoading(false));
  }, [country, language, scope, labels.login]);

  return (
    <section className="simple-screen ranking-screen">
      <h2>{labels.overall}</h2>
      <div className="ranking-tabs">
        {Object.entries(names).map(([key, label]) => (
          <button
            key={key}
            className={scope === key ? "active" : ""}
            onClick={() => setScope(key)}
          >
            {label}
          </button>
        ))}
      </div>
      {loading ? (
        <div
          className="ranking-list ranking-skeleton"
          aria-label="Carregando ranking"
        >
          {Array.from({ length: 5 }, (_, index) => (
            <div className="ranking-row" key={index}>
              <i />
              <span />
              <b />
            </div>
          ))}
        </div>
      ) : error ? (
        <p className="notice error-notice">{error}</p>
      ) : entries.length === 0 ? (
        <p>{labels.empty}</p>
      ) : (
        <div className="ranking-list">
          {entries.map((entry) => (
            <div
              className="ranking-row"
              key={`${entry.rank}-${entry.nickname}`}
            >
              <strong>{entry.rank}</strong>
              <span>{entry.nickname}</span>
              <b>{entry.points}</b>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function TutorialProgress({
  step,
  label,
}: {
  step: number;
  label: string;
}) {
  return (
    <div className="tutorial-progress">
      <div>
        {Array.from({ length: 4 }, (_, index) => (
          <span className={index < step ? "filled" : ""} key={index} />
        ))}
      </div>
      <small>
        {step}/4 {label}
      </small>
    </div>
  );
}

export type TutorialLabels = {
  stepOne: string;
  stepOneHint: string;
  stepTwo: string;
  stepTwoHint: string;
  stepThree: string;
  stepThreeHint: string;
  stepFour: string;
  stepFourHint: string;
  training: string;
  skip: string;
  continue: string;
  finish: string;
  points: string;
  attempts: string;
  layer: string;
  progressive: string;
  reveal: string;
  allRevealed: string;
  answer: string;
  typeAnswer: string;
  confirm: string;
  correct: string;
  share: string;
  back: string;
  noRanking: string;
  progress: string;
  answerValue: string;
};

export function TutorialGame({
  step,
  level,
  points,
  drawing,
  guess,
  notice,
  labels,
  onGuess,
  onReveal,
  onContinue,
  onSubmit,
  onFinish,
  onSkip,
}: {
  step: number;
  level: number;
  points: number;
  drawing: Drawing;
  guess: string;
  notice: string;
  labels: TutorialLabels;
  onGuess: (value: string) => void;
  onReveal: () => void;
  onContinue: () => void;
  onSubmit: () => void;
  onFinish: () => void;
  onSkip: () => void;
}) {
  const titles = [
    labels.stepOne,
    labels.stepTwo,
    labels.stepThree,
    labels.stepFour,
  ];
  const hints = [
    labels.stepOneHint,
    labels.stepTwoHint,
    labels.stepThreeHint,
    labels.stepFourHint,
  ];
  const canReveal = step < 3 && level < 3;
  return (
    <section className="tutorial-game">
      <div className="tutorial-top">
        <span>{labels.training}</span>
        <button className="tutorial-skip" onClick={onSkip}>
          {labels.skip}
        </button>
      </div>
      <TutorialProgress step={step} label={labels.progress} />
      <h2>{titles[step - 1]}</h2>
      <p className="tutorial-hint">{hints[step - 1]}</p>
      <DrawingCard
        points={points}
        scoreLabel={labels.points}
        errors={0}
        attemptsLabel={labels.attempts}
        level={Math.min(level, 3)}
        layerTotal={3}
        layerLabel={labels.layer}
        progressiveLabel={labels.progressive}
        hint={
          canReveal ? (
            <HintButton
              onClick={onReveal}
              disabled={false}
              allRevealed={false}
              label={labels.reveal}
              disabledLabel={labels.allRevealed}
              cost="-15 pts"
            />
          ) : null
        }
      >
        <DrawingView drawing={drawing} level={Math.min(level, 3)} />
      </DrawingCard>
      {step === 2 && level >= 3 && (
        <PrimaryButton onClick={onContinue} disabled={false}>
          {labels.continue}
        </PrimaryButton>
      )}
      {step === 3 && (
        <>
          <AnswerInput
            value={guess}
            onChange={onGuess}
            onSubmit={onSubmit}
            disabled={false}
            label={labels.answer}
            placeholder={labels.typeAnswer}
          />
          <PrimaryButton
            onClick={onSubmit}
            disabled={guess.trim().length === 0}
          >
            {labels.confirm}
          </PrimaryButton>
          {notice && (
            <p className="notice error-notice" role="status">
              {notice}
            </p>
          )}
        </>
      )}
      {step === 4 && (
        <div className="tutorial-result">
          <GameResult
            answer={labels.answerValue}
            points={points}
            answerLabel={labels.answer}
            pointsLabel={labels.points}
            shareLabel={labels.share}
            backLabel={labels.finish}
            onShare={() => undefined}
            onBack={onFinish}
            showShare={false}
          />
          <p className="tutorial-note">{labels.noRanking}</p>
        </div>
      )}
    </section>
  );
}
