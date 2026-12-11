"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import {
  AppHeader,
  AppNavigation,
  AnswerInput,
  AuthScreen,
  DailyChallengeHeader,
  DrawingCard,
  DrawingLoading,
  ElosGame,
  GameLanguageSelector,
  GameCard,
  GameResult,
  HintButton,
  HomeSkeleton,
  LanguageSelector,
  LexoGame,
  PrimaryButton,
  RankingPanel,
  TutorialGame,
  WeeklyProgressCalendar,
} from "./components";
import { RumoGame } from "./rumo/components";
import { DrawingView } from "../../../packages/drawing-engine";
import { CONTENT_COUNT } from "../../../packages/database/content-meta";
import { dailyIndex, normalize } from "../../../packages/game-engine/index.mjs";
import { brazilDay } from "../../../packages/game-engine/calendar";
import { messages } from "../../../packages/i18n";
import {
  approvedLanguages,
  gameRegistry,
  type GameDefinition,
  type GameId,
  type PlatformLanguage,
} from "../../../packages/platform";
import trainingDrawingJson from "../../../content/training/bicycle.json";
import type { Drawing } from "../../../packages/drawing-schema";

const langs = {
  pt: "🇧🇷 Português",
  en: "🇺🇸 English",
  es: "🇪🇸 Español",
  fr: "🇫🇷 Français",
} as const;
const challengeLangs = { pt: langs.pt, en: langs.en, es: langs.es } as const;
const langNames = {
  pt: "Português",
  en: "English",
  es: "Español",
  fr: "Français",
} as const;
type Lang = keyof typeof langs;
type Screen =
  | "tutorial"
  | "home"
  | "game"
  | "lexo"
  | "elos"
  | "rumo"
  | "game-select"
  | "settings"
  | "auth"
  | "history"
  | "ranking";
type Feedback = "correct" | "present" | "absent";
type Attempt = { guess: string; feedback: Feedback[] };
type Result = {
  day: string;
  locale: Lang;
  wordLength: number;
  feedback: Feedback[];
  drawing: Drawing;
  won: boolean;
  failed: boolean;
  errors?: number;
  points: number;
  answer: string | null;
};
type Game = {
  level: number;
  errors: number;
  attempts: Attempt[];
  result?: Result;
};
type WeekStatus = "resolved" | "notResolved" | "notPlayed" | "future";

const trainingDrawing = trainingDrawingJson as Drawing;
const fresh = (): Game => ({ level: 1, errors: 0, attempts: [] });
const day = () => brazilDay();
const dateLocales: Record<Lang, string> = {
  pt: "pt-BR",
  en: "en-US",
  es: "es-ES",
  fr: "fr-FR",
};
const langFlags: Record<Lang, string> = {
  pt: "🇧🇷",
  en: "🇺🇸",
  es: "🇪🇸",
  fr: "🇫🇷",
};
const challengeDate = (language: Lang) =>
  new Intl.DateTimeFormat(dateLocales[language], {
    weekday: "long",
    day: "numeric",
    month: "long",
  })
    .format(new Date(`${day()}T12:00:00Z`))
    .toUpperCase();
const toDate = (key: string) => new Date(`${key}T00:00:00Z`);
const dateKey = (date: Date) => date.toISOString().slice(0, 10);

function shareText(
  challenge: string,
  language: Lang,
  result: Result,
  attempts: Attempt[],
  level: number,
) {
  const attemptSquares = `${attempts.map((_, index) => (index === attempts.length - 1 && result.won ? "🟩" : "🟥")).join("")}${"⬛".repeat(Math.max(0, 7 - attempts.length))}`;
  const layerCount = Math.max(0, level - 1);
  const layerSquares = `${"🟩".repeat(layerCount)}${"⬛".repeat(Math.max(0, 4 - layerCount))}`;
  return `✦ T R A Ç O S\nDesafio ${challenge} · ${langFlags[language]}\n\n🎯 ${result.won ? "Mistério desvendado!" : "Mistério não desvendado!"}\n\nTentativas: ${attempts.length}/7\n${attemptSquares}\n\nTraços extras: ${layerCount}/4\n${layerSquares}\n\n🏆 ${result.points}/100 pontos\n\nVocê consegue superar meu resultado?\nNem tudo precisa estar desenhado.`;
}

function getWeek(
  primary: Lang,
  games: Record<string, Game>,
  weekdays: string[],
) {
  const today = day();
  const current = toDate(today);
  current.setUTCDate(current.getUTCDate() - current.getUTCDay());
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(current);
    date.setUTCDate(current.getUTCDate() + index);
    const key = dateKey(date);
    const game = games[`${key}:${primary}`];
    let status: WeekStatus = "notPlayed";
    if (key > today) status = "future";
    else if (game?.result?.won) status = "resolved";
    else if (game?.result) status = "notResolved";
    return {
      date: key,
      weekday: weekdays[index],
      number: date.getUTCDate(),
      status,
      current: key === today,
    };
  });
}

function weekRange(days: { date: string }[], language: Lang) {
  const formatter = new Intl.DateTimeFormat(dateLocales[language], {
    day: "numeric",
    month: "short",
  });
  return `${formatter.format(toDate(days[0].date))} - ${formatter.format(toDate(days[6].date))}`;
}

function streakFor(primary: Lang, games: Record<string, Game>) {
  const today = day();
  let cursor = toDate(today);
  if (!games[`${today}:${primary}`]?.result?.won)
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  let streak = 0;
  while (games[`${dateKey(cursor)}:${primary}`]?.result?.won) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export default function Page() {
  const [ui, setUi] = useState<Lang>("pt");
  const [primary, setPrimary] = useState<Lang>("pt");
  const [enabled, setEnabled] = useState<Lang[]>(["pt"]);
  const [locale, setLocale] = useState<Lang>("pt");
  const [screen, setScreen] = useState<Screen>("home");
  const [showCalendar, setShowCalendar] = useState(true);
  const [selectedGameId, setSelectedGameId] = useState<GameId>("tracos");
  const [platformGames, setPlatformGames] =
    useState<GameDefinition[]>(gameRegistry);
  const [completedGames, setCompletedGames] = useState<string[]>([]);
  const [games, setGames] = useState<Record<string, Game>>({});
  const [ready, setReady] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [guess, setGuess] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [tutorialStep, setTutorialStep] = useState(1);
  const [tutorialLevel, setTutorialLevel] = useState(1);
  const [tutorialPoints, setTutorialPoints] = useState(100);
  const [tutorialGuess, setTutorialGuess] = useState("");
  const [tutorialNotice, setTutorialNotice] = useState("");
  const [tutorialCompleted, setTutorialCompleted] = useState(false);
  const [user, setUser] = useState<{
    id: string;
    nickname: string;
    fullName: string;
    country: string;
  } | null>(null);
  const [authRegister, setAuthRegister] = useState(false);

  const t = messages[ui];
  const key = `${day()}:${locale}`;
  const game = games[key] || fresh();
  const result = game.result;
  const attempts = game.attempts || [];
  const ended = Boolean(result?.won || result?.failed);
  const possiblePoints = Math.max(
    0,
    100 - (game.level - 1) * 15 - game.errors * 5,
  );
  const challengeNumberFor = (language: Lang) =>
    `#${String(dailyIndex(day(), language, CONTENT_COUNT) + 1).padStart(3, "0")}`;
  const challengeNumber = challengeNumberFor(locale);
  const primaryChallengeNumber = challengeNumberFor(primary);
  const week = getWeek(primary, games, t.daysShort);
  const completedWeek = week.filter(
    (item) => item.status === "resolved",
  ).length;
  const completedTracosGames = Object.entries(games)
    .filter(([itemKey]) => itemKey.endsWith(`:${primary}`))
    .map(([, item]) => item)
    .filter((item) => item.result?.won || item.result?.failed);
  const wins = completedTracosGames.filter((item) => item.result?.won).length;
  const stats = {
    accuracy: completedTracosGames.length
      ? Math.round((wins / completedTracosGames.length) * 100)
      : 0,
    points: completedTracosGames.reduce(
      (sum, item) => sum + (item.result?.points || 0),
      0,
    ),
    streak: streakFor(primary, games),
  };
  const trainingAnswer = (
    {
      pt: "Bicicleta",
      en: "Bicycle",
      es: "Bicicleta",
      fr: "Bicyclette",
    } as const
  )[ui];

  useEffect(() => {
    void fetch("/api/auth")
      .then((response) => response.json())
      .then((data) => setUser(data.user || null))
      .catch(() => undefined)
      .finally(() => setAuthReady(true));
  }, []);

  useEffect(() => {
    void fetch("/api/games")
      .then((response) => response.json())
      .then((data) => {
        if (Array.isArray(data)) setPlatformGames(data);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;
    try {
      const prefs = JSON.parse(localStorage.getItem("tracos-prefs") || "null");
      const completed = Boolean(prefs?.tutorialCompleted);
      if (prefs) {
        setUi(prefs.ui);
        setPrimary(prefs.primary);
        setEnabled(prefs.enabled);
        setLocale(prefs.primary);
        setCompletedGames(
          Array.isArray(prefs.completedGames) ? prefs.completedGames : [],
        );
        setTutorialCompleted(completed);
        setScreen("home");
      }
      if (!user) {
        const saved = JSON.parse(localStorage.getItem("tracos-games") || "{}");
        const migrated = Object.fromEntries(
          Object.entries(saved).map(([itemKey, item]) => {
            const oldGame = item as Game;
            return [
              itemKey,
              oldGame.result && !oldGame.result.wordLength
                ? {
                    level: oldGame.level || 1,
                    errors: oldGame.errors || 0,
                    attempts: [],
                  }
                : { ...oldGame, attempts: oldGame.attempts || [] },
            ];
          }),
        );
        setGames(migrated);
        setReady(true);
      } else {
        void fetch("/api/history")
          .then(async (response) => {
            const data = await response.json();
            if (!response.ok) throw new Error(data.error);
            const completedGameIds = Array.from(
              new Set<string>(
                (data.entries || []).map(
                  (entry: { game_key: string }) => entry.game_key,
                ),
              ),
            );
            const remoteGames = Object.fromEntries(
              (data.entries || [])
                .filter((entry: { game_key: string }) => entry.game_key === "tracos")
                .map(
                (entry: {
                  challenge_date: string;
                  language_code: Lang;
                  points: number;
                  won: boolean;
                  hints: number;
                  errors: number;
                  drawing: Drawing | null;
                }) => [
                  `${entry.challenge_date}:${entry.language_code}`,
                  {
                    level: Math.min(5, entry.hints + 1),
                    errors: entry.errors,
                    attempts: [],
                    result: {
                      day: entry.challenge_date,
                      locale: entry.language_code,
                      wordLength: 0,
                      feedback: [],
                      drawing: entry.drawing || trainingDrawing,
                      won: entry.won,
                      failed: !entry.won,
                      errors: entry.errors,
                      points: entry.points,
                      answer: null,
                    },
                  },
                  ],
                ),
            );
            if (!cancelled) {
              setCompletedGames(completedGameIds);
              setGames(remoteGames);
              setReady(true);
            }
          })
          .catch(() => {
            if (!cancelled) {
              setGames({});
              setReady(true);
            }
          });
      }
    } catch {
      // Ignore malformed local demo data and start with clean preferences.
      setGames({});
      setReady(true);
    }
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  useEffect(() => {
    if (ready && !user) {
      localStorage.setItem(
        "tracos-prefs",
        JSON.stringify({ ui, primary, enabled, tutorialCompleted, completedGames }),
      );
      localStorage.setItem("tracos-games", JSON.stringify(games));
    }
  }, [ready, user, ui, primary, enabled, tutorialCompleted, completedGames, games]);

  async function request(
    level: number,
    errors: number,
    answer?: string,
    action: "start" | "hint" | "guess" = answer ? "guess" : "start",
  ) {
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, level, errors, guess: answer, action }),
      });
      if (!response.ok) throw new Error("challenge request failed");
      const data: Result = await response.json();
      setGames((old) => {
        const previous = old[key] || fresh();
        const nextAttempts = answer
          ? [
              ...(previous.attempts || []),
              { guess: answer, feedback: data.feedback },
            ]
          : previous.attempts || [];
        return {
          ...old,
          [key]: {
            level,
            errors: data.errors ?? errors,
            attempts: nextAttempts,
            result: data,
          },
        };
      });
      if (answer && !data.won && !data.failed) setNotice(t.tryAgain);
      if (answer && (data.won || data.failed))
        track("game_completed", "tracos", locale);
      setGuess("");
    } catch {
      setNotice("Connection error / Tente novamente");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (ready && screen === "game" && !result && !busy)
      void request(game.level, game.errors, undefined, "start");
  }, [ready, screen, locale, result, busy]);

  const openTutorial = () => {
    setTutorialStep(1);
    setTutorialLevel(1);
    setTutorialPoints(100);
    setTutorialGuess("");
    setTutorialNotice("");
    setScreen("tutorial");
  };
  const finishTutorial = () => {
    setTutorialCompleted(true);
    setScreen("home");
  };
  const track = (
    eventName: string,
    gameId: GameId = "tracos",
    language: Lang = locale,
  ) => {
    void fetch("/api/telemetry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventName,
        gameId,
        language,
        screen,
        challengeId: `${day()}:${language}`,
      }),
    }).catch(() => undefined);
  };
  const startRound = (language: Lang = primary) => {
    track("game_language_selected", "tracos", language);
    track("game_started", "tracos", language);
    setLocale(language);
    setNotice("");
    setScreen("game");
  };
  const startLexo = (language: Lang = primary) => {
    track("game_language_selected", "lexo", language);
    track("game_started", "lexo", language);
    setLocale(language);
    setScreen("lexo");
  };
  const startElos = (language: Lang = primary) => {
    track("game_language_selected", "elos", language);
    track("game_started", "elos", language);
    setShowCalendar(true);
    setLocale(language);
    setScreen("elos");
  };
  const startRumo = (language: Lang = primary) => {
    track("game_language_selected", "rumo", language);
    track("game_started", "rumo", language);
    setLocale(language);
    setScreen("rumo");
  };
  const openGame = (game: GameDefinition) => {
    track("game_selected", game.id);
    setSelectedGameId(game.id);
    if (game.id === "lexo" && game.playable && game.enabled) startLexo(primary);
    else if (game.id === "elos" && game.playable && game.enabled)
      startElos(primary);
    else if (game.id === "rumo" && game.playable && game.enabled)
      startRumo(primary);
    else setScreen("game-select");
  };
  const selectedGame =
    platformGames.find((game) => game.id === selectedGameId) || gameRegistry[0];
  const markGameCompleted = (gameId: string) =>
    setCompletedGames((old) =>
      old.includes(gameId) ? old : [...old, gameId],
    );
  const choose = (language: Lang) => {
    setLocale(language);
    setGuess("");
    setNotice("");
    setScreen("home");
  };
  const submitGuess = () => {
    if (busy || guess.trim().length === 0 || attempts.length >= 7) return;
    void request(game.level, game.errors, guess, "guess");
  };
  const revealTutorial = () => {
    if (tutorialStep === 1) {
      setTutorialStep(2);
      setTutorialLevel(2);
      setTutorialPoints(85);
    } else if (tutorialStep === 2) {
      setTutorialLevel(3);
      setTutorialPoints(70);
    }
  };
  const submitTutorial = () => {
    if (normalize(tutorialGuess) === normalize(trainingAnswer)) {
      setTutorialStep(4);
      setTutorialNotice("");
    } else setTutorialNotice(t.tutorialWrong);
  };
  const skipTutorial = () => finishTutorial();
  const copyShareText = async () => {
    if (result)
      await navigator.clipboard?.writeText(
        shareText(challengeNumber, locale, result, attempts, game.level),
      );
  };
  const tutorialLabels = {
    stepOne: t.tutorialStepOne,
    stepOneHint: t.tutorialStepOneHint,
    stepTwo: t.tutorialStepTwo,
    stepTwoHint: t.tutorialStepTwoHint,
    stepThree: t.tutorialStepThree,
    stepThreeHint: t.tutorialStepThreeHint,
    stepFour: t.tutorialStepFour,
    stepFourHint: t.tutorialStepFourHint,
    training: t.tutorialTraining,
    skip: t.tutorialSkip,
    continue: t.tutorialContinue,
    finish: t.finishTutorial,
    points: t.points,
    attempts: t.attempts,
    layer: t.layer,
    progressive: t.progressive,
    reveal: t.revealMore,
    allRevealed: t.allRevealed,
    answer: t.answer,
    typeAnswer: t.typeAnswer,
    confirm: t.confirm,
    correct: t.correct,
    share: t.share,
    back: t.back,
    noRanking: t.tutorialStepFourHint,
    progress: t.tutorialProgress,
    answerValue: trainingAnswer,
  };
  const authLabels = {
    title: t.accountTitle,
    login: t.login,
    register: t.register,
    nickname: t.nickname,
    fullName: t.fullName,
    country: t.country,
    password: t.password,
    submitLogin: t.submitLogin,
    submitRegister: t.submitRegister,
    switchToLogin: t.switchToLogin,
    switchToRegister: t.switchToRegister,
  };
  const rumoLabels = {
    back: t.back,
    continue: t.rumoContinue,
    recap: t.rumoRecap,
    progress: t.rumoProgress,
    discovered: t.rumoDiscovered,
    today: t.rumoToday,
    attempts: t.attempts,
    answer: t.answer,
    confirm: t.confirm,
    wrong: t.rumoWrong,
    correct: t.correct,
    next: t.rumoNext,
    final: t.rumoFinal,
    finalSuccess: t.rumoFinalSuccess,
    finalFailure: t.rumoFinalFailure,
    tryAgain: t.tryAgain,
    share: t.share,
    shareCopied: t.shareCopied,
    resetDay: t.rumoResetDay,
  };
  const enabledChallengeLanguages = enabled.filter((language) =>
    approvedLanguages.includes(language as PlatformLanguage),
  );
  const completedLanguages = enabledChallengeLanguages.filter((language) => {
    const item = games[`${day()}:${language}`];
    return item?.result?.won || item?.result?.failed;
  }).length;
  const nextLanguage = ended
    ? enabledChallengeLanguages.find(
        (language) =>
          language !== locale && !games[`${day()}:${language}`]?.result,
      )
    : undefined;
  const gameProgress = `${completedLanguages}/${Math.max(enabledChallengeLanguages.length, 1)} ${t.gameProgress}`;
  const selectorLanguages = enabledChallengeLanguages.map((language) => {
    const item = games[`${day()}:${language}`];
    const finished = Boolean(item?.result?.won || item?.result?.failed);
    const status = finished
      ? item?.result?.won
        ? t.completedSuccess
        : t.completedFailure
      : item?.result
        ? t.inProgress
        : t.available;
    const action = finished
      ? t.resultDaily
      : item?.result
        ? t.continueDaily
        : t.playDaily;
    return {
      code: language,
      name: langNames[language],
      status,
      score: item?.result?.points || 0,
      action,
      finished,
    };
  });
  const accountHeader = authReady && ready && (
    <DailyChallengeHeader
      date={challengeDate(ui)}
      title={user ? `@${user.nickname}` : t.homeTitle}
      subtitle={user ? user.fullName : t.homeSubtitle}
      language={langs[primary]}
      challenge={primaryChallengeNumber}
      streak={stats.streak}
      labels={{ daysFollowed: `${t.days} ${t.streak}` }}
    />
  );

  return (
    <main>
      <AppHeader
        onHelp={openTutorial}
        onSettings={() => setScreen("settings")}
        helpLabel={t.help}
        settingsLabel={t.settings}
        tagline={t.platformTagline}
      />
      {screen !== "tutorial" &&
        screen !== "auth" &&
        screen !== "settings" &&
        accountHeader}
      {screen === "home" && (
        <div className="back-slot">
          {authReady && ready && !user && (
            <button
              className="session-prompt"
              onClick={() => {
                setAuthRegister(false);
                setScreen("auth");
              }}
            >
              {t.accessOrRegister}
              <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {screen === "tutorial" && (
        <TutorialGame
          step={tutorialStep}
          level={tutorialLevel}
          points={tutorialPoints}
          drawing={trainingDrawing}
          guess={tutorialGuess}
          notice={tutorialNotice}
          labels={tutorialLabels}
          onGuess={setTutorialGuess}
          onReveal={revealTutorial}
          onContinue={() => setTutorialStep(3)}
          onSubmit={submitTutorial}
          onFinish={finishTutorial}
          onSkip={skipTutorial}
        />
      )}

      {screen === "auth" && (
        <AuthScreen
          labels={authLabels}
          startInRegister={authRegister}
          onAuthenticated={(authenticatedUser) => {
            setUser(authenticatedUser);
            setScreen("home");
          }}
        />
      )}

      {screen === "game-select" && (
        <GameLanguageSelector
          game={selectedGame}
          languages={
            selectedGame.id === "tracos" &&
            selectedGame.playable &&
            selectedGame.enabled
              ? selectorLanguages
              : selectorLanguages.map((item) => ({
                  ...item,
                  status: t.unavailable,
                  action: t.comingSoon,
                }))
          }
          selected={locale}
          onSelect={(language) => {
            if (
              selectedGame.id === "tracos" &&
              selectedGame.playable &&
              selectedGame.enabled
            )
              startRound(language);
          }}
          onBack={() => {
            track("returned_to_home");
            setScreen("home");
          }}
          labels={{
            back: t.back,
            gameLanguages: t.gameLanguages,
            score: t.totalPoints,
            progress: t.gameProgress,
          }}
        />
      )}

      {screen === "home" &&
        (!authReady || !ready ? (
          <HomeSkeleton />
        ) : (
          <>
            {showCalendar && (
              <WeeklyProgressCalendar
                days={week}
                range={weekRange(week, ui)}
                completed={completedWeek}
                total={7}
                labels={{
                  title: t.weekly,
                  completed: t.weekCompleted,
                  resolved: t.resolved,
                  notResolved: t.notResolved,
                  notPlayed: t.notPlayed,
                  future: t.future,
                  current: t.currentDay,
                }}
              />
            )}
            <section className="games-section">
              <h2>{t.gamesTitle}</h2>
              <p className="games-hint">{t.gamesHint}</p>
              <div className="game-grid">
                {platformGames
                  .filter((game) => game.enabled)
                  .map((game) => (
                    <GameCard
                      key={game.id}
                      game={game}
                      status={game.playable ? t.available : t.comingSoon}
                      progress={
                        game.id === "tracos"
                          ? gameProgress
                          : game.id === "rumo"
                            ? t.rumoChapterProgress
                          : game.playable
                            ? `${completedGames.includes(game.id) ? 1 : 0}/1 ${t.gameProgress}`
                            : t.comingSoon
                      }
                      onClick={() => openGame(game)}
                      comingSoonLabel={t.comingSoon}
                    />
                  ))}
              </div>
            </section>
          </>
        ))}

      {screen === "game" && (
        <>
          <DrawingCard
            points={possiblePoints}
            scoreLabel={t.points}
            errors={game.errors}
            attemptsLabel={t.errors}
            level={result?.won ? result.drawing.layers.length : game.level}
            layerLabel={t.layer}
            progressiveLabel={t.progressive}
            success={result?.won}
            hint={
              !ended && (
                <HintButton
                  onClick={() =>
                    void request(
                      Math.min(5, game.level + 1),
                      game.errors,
                      undefined,
                      "hint",
                    )
                  }
                  disabled={busy || game.level >= 5}
                  allRevealed={game.level >= 5}
                  label={t.revealMore}
                  disabledLabel={t.allRevealed}
                  cost="-15 pts"
                />
              )
            }
          >
            {result ? (
              <DrawingView
                drawing={result.drawing}
                level={result.won ? result.drawing.layers.length : game.level}
              />
            ) : (
              <DrawingLoading />
            )}
          </DrawingCard>
          <section className="answer-section">
            {!ended && (
              <>
                <h2>{t.question}</h2>
                <p className="answer-subtitle">{t.instructions}</p>
                <AnswerInput
                  value={guess}
                  onChange={setGuess}
                  onSubmit={submitGuess}
                  disabled={busy || attempts.length >= 7}
                  label={t.answer}
                  placeholder={t.typeAnswer}
                />
                <PrimaryButton
                  onClick={submitGuess}
                  disabled={
                    busy || guess.trim().length === 0 || attempts.length >= 7
                  }
                >
                  {t.confirm}
                </PrimaryButton>
                {notice && (
                  <p className="notice error-notice" role="status">
                    {notice}
                  </p>
                )}
              </>
            )}
            {ended && (
              <GameResult
                answer={result?.answer || null}
                points={result?.points || 0}
                answerLabel={t.correctAnswer}
                pointsLabel={t.points}
                shareLabel={t.share}
                shareCopiedLabel={t.shareCopied}
                backLabel={t.back}
                onShare={copyShareText}
                onBack={() => setScreen("home")}
                won={result?.won}
                successLabel={t.correct}
                attempts={attempts.length}
                attemptsLabel={t.attempts}
                nextLanguage={nextLanguage ? langNames[nextLanguage] : null}
                nextLanguageLabel={t.nextLanguage}
                onNextLanguage={
                  nextLanguage ? () => startRound(nextLanguage) : undefined
                }
                exploreGamesLabel={t.exploreGames}
                onExploreGames={() => setScreen("home")}
              />
            )}
          </section>
        </>
      )}
      {screen === "lexo" && (
        <LexoGame
          language={locale}
          onBack={() => setScreen("home")}
          onFinished={() => markGameCompleted("lexo")}
          challenge={challengeNumber}
          shareCopiedLabel={t.shareCopied}
        />
      )}
      {screen === "elos" && (
        <ElosGame
          language={locale}
          onBack={() => setScreen("home")}
          challenge={challengeNumber}
          shareCopiedLabel={t.shareCopied}
          onFinished={() => {
            markGameCompleted("elos");
            setShowCalendar(false);
          }}
        />
      )}
      {screen === "rumo" && (
        <RumoGame
          language={locale}
          labels={rumoLabels}
          onBack={() => setScreen("home")}
        />
      )}

      {screen === "settings" && (
        <section className="simple-screen">
          <h2>{t.settings}</h2>
          <p className="account-summary">
            {user?.fullName}
            <strong>@{user?.nickname}</strong>
          </p>
          <LanguageSelector
            label={t.interfaceLanguage}
            value={ui}
            onChange={(value) => setUi(value as Lang)}
            options={langs}
          />
          <LanguageSelector
            label={t.primaryLanguage}
            value={primary}
            onChange={(value) => {
              const language = value as Lang;
              setPrimary(language);
              setEnabled((old) => Array.from(new Set([...old, language])));
              setLocale(language);
            }}
            options={challengeLangs}
          />
          <h3>{t.extraLanguages}</h3>
          {(Object.keys(challengeLangs) as Lang[]).map((language) => (
            <label className="check" key={language}>
              <input
                type="checkbox"
                checked={enabled.includes(language)}
                disabled={language === primary}
                onChange={(event) =>
                  setEnabled((old) =>
                    event.target.checked
                      ? [...old, language]
                      : old.filter((item) => item !== language),
                  )
                }
              />
              <span className="language-flag" aria-hidden="true">
                {langFlags[language]}
              </span>
              <span>{langNames[language]}</span>
            </label>
          ))}
          <div className="settings-actions">
            <button onClick={() => choose(primary)}>{t.save}</button>
            <button className="secondary-button" onClick={openTutorial}>
              {t.tutorialLabel}
            </button>
            <button
              className="auth-switch"
              onClick={async () => {
                await fetch("/api/auth", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "logout" }),
                });
                setUser(null);
                setScreen("auth");
              }}
            >
              {t.logout}
            </button>
          </div>
        </section>
      )}
      {screen === "history" && (
        <section className="simple-screen">
          <h2>{t.history}</h2>
          {Object.entries(games)
            .filter(([, item]) => item.result?.won || item.result?.failed)
            .map(([itemKey, item]) => (
              <p key={itemKey}>
                {itemKey} · {item.result?.points} {t.points}
              </p>
            ))}
          {!Object.values(games).some(
            (item) => item.result?.won || item.result?.failed,
          ) && <p>{t.noGames}</p>}
        </section>
      )}
      {screen === "ranking" &&
        (user ? (
          <RankingPanel
            labels={{
              overall: t.ranking,
              international: t.rankingInternational,
              national: t.rankingNational,
              language: t.rankingLanguage,
              login: t.rankingUnavailable,
              empty: t.rankingEmpty,
            }}
            country={user.country}
            language={primary}
          />
        ) : (
          <section className="simple-screen">
            <h2>{t.ranking}</h2>
            <p>{t.rankingUnavailable}</p>
          </section>
        ))}

      <AppNavigation
        screen={screen}
        onHome={() => setScreen("home")}
        onHistory={() => setScreen("history")}
        onRanking={() => setScreen("ranking")}
        onProfile={() => {
          setAuthRegister(false);
          setScreen(user ? "settings" : "auth");
        }}
        labels={{
          home: t.home,
          history: t.history,
          ranking: t.ranking,
          profile: t.profile,
        }}
      />
    </main>
  );
}
