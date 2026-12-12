import { randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { brazilDay } from '../../../../../packages/game-engine/calendar';
import {
  getRumoDay,
  localeOrDefault,
  publicDay,
  rumoIllustration,
  rumoScore,
  rumoWeek,
  RUMO_MAX_ATTEMPTS,
} from '../../../../../packages/rumo-engine';
import type { RumoLocale } from '../../../../../packages/rumo-engine/types';
import { admin, currentUser, saveGameScore, SESSION_COOKIE } from '../../../lib/auth';

function testMode() {
  return process.env.NODE_ENV !== 'production' && process.env.RUMO_TEST_MODE !== 'false';
}

function requestedStage(value: unknown) {
  const stage = Number(value);
  return Number.isInteger(stage) && stage >= 1 && stage <= 5 ? stage : null;
}

function publicPayload(stage: number, locale: RumoLocale) {
  const day = getRumoDay(stage);
  return {
    chapter: {
      id: rumoWeek.id,
      number: rumoWeek.weekNumber,
      title: rumoWeek.title[locale],
      subtitle: rumoWeek.subtitle[locale],
    },
    week: rumoWeek,
    illustration: rumoIllustration,
    day: {
      ...publicDay(day),
      kind: day.kind[locale],
      title: day.title[locale],
      story: day.story[locale],
      clue: day.clue[locale],
      question: day.question[locale],
      options: day.options.map((option) => ({ id: option.id, label: option.label[locale] })),
    },
  };
}

async function currentPlayer() {
  const store = await cookies();
  return currentUser(store.get(SESSION_COOKIE)?.value).catch(() => null);
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const locale = localeOrDefault(body.locale);
    const isTest = testMode();
    const today = brazilDay();
    const user = await currentPlayer();
    let serverHistory: { stage: number; points: number; correct: boolean; clue: string }[] = [];
    // Rumo progress belongs to the player, not to the calendar day.
    let stage = requestedStage(body.stage) || 1;
    if (!isTest && user) {
      try {
        const { data: progress } = await admin()
          .from('rumo_progress')
          .select('completed_days')
          .eq('user_id', user.id)
          .eq('week_id', rumoWeek.id)
          .eq('language_code', locale)
          .maybeSingle();
        const completedDays = Array.isArray(progress?.completed_days) ? progress.completed_days : [];
        const highestCompleted = Math.max(0, ...completedDays.map(Number).filter(Number.isInteger));
        stage = Math.min(5, highestCompleted + 1);
        if (body.action !== 'guess' && completedDays.length) {
          const { data: attempts } = await admin()
            .from('rumo_attempts')
            .select('day_number,attempt_number,points_after,is_correct')
            .eq('user_id', user.id)
            .eq('week_id', rumoWeek.id)
            .eq('language_code', locale)
            .order('attempt_number', { ascending: false });
          const latest = new Map<number, { points: number; correct: boolean }>();
          for (const attempt of attempts || []) {
            if (!latest.has(attempt.day_number)) latest.set(attempt.day_number, { points: attempt.points_after, correct: attempt.is_correct });
          }
          serverHistory = completedDays.map((completedStage) => ({
            stage: completedStage,
            points: latest.get(completedStage)?.points || 0,
            correct: latest.get(completedStage)?.correct || false,
            clue: getRumoDay(completedStage).clue[locale],
          }));
        }
      } catch {
        // A missing optional progress table must not block a new game.
      }
    }

    if (!stage) {
      return NextResponse.json(
        { error: 'O próximo capítulo ainda não está disponível.' },
        { status: 404 },
      );
    }

    const action = body.action === 'guess' ? 'guess' : 'start';
    const payload = publicPayload(stage, locale);
    if (action === 'start') {
      return NextResponse.json({
        ...payload,
        stage,
        history: serverHistory,
        challengeDate: isTest ? `teste-${stage}` : today,
        testMode: isTest,
        maxAttempts: RUMO_MAX_ATTEMPTS,
      });
    }

    const choice = typeof body.choice === 'string' ? body.choice : '';
    const attempts = Math.max(0, Number(body.attempts) || 0) + 1;
    if (attempts > RUMO_MAX_ATTEMPTS) {
      return NextResponse.json({ error: 'Esta etapa já terminou.' }, { status: 400 });
    }

    const day = getRumoDay(stage);
    const validChoice = day.options.some((option) => option.id === choice);
    if (!validChoice) {
      return NextResponse.json({ error: 'Escolha uma opção válida.' }, { status: 400 });
    }

    const correct = choice === day.answer;
    const failed = !correct && attempts >= RUMO_MAX_ATTEMPTS;
    const ended = correct || failed;
    const points = rumoScore(Math.max(0, attempts - 1), correct);
    const challengeDate = isTest ? `2026-12-${String(13 + stage).padStart(2, '0')}` : today;
    if (user) {
      try {
        if (!isTest) {
          const { data: challenge } = await admin()
            .from('rumo_challenges')
            .upsert({
              week_id: rumoWeek.id,
              challenge_date: challengeDate,
              day_number: stage,
              language_code: locale,
              public_payload: payload.day,
              solution_payload: { answer: day.answer, explanation: day.explanation[locale] },
              layer_key: day.layer,
              enabled: true,
            }, { onConflict: 'week_id,day_number,language_code' })
            .select('id')
            .single();
          if (challenge) {
            await admin().from('rumo_attempts').insert({
              user_id: user.id,
              challenge_id: challenge.id,
              week_id: rumoWeek.id,
              challenge_date: challengeDate,
              day_number: stage,
              language_code: locale,
              attempt_number: attempts,
              choice_key: choice,
              is_correct: correct,
              points_after: points,
              request_id: randomUUID(),
            });
          }
        }
      } catch (error) {
        console.error('Rumo attempt persistence failed', error);
      }
      if (ended) try {
        await saveGameScore(user, {
          gameKey: 'rumo',
          challengeDate,
          languageCode: locale,
          points,
          won: correct,
          hints: 0,
          errors: Math.min(RUMO_MAX_ATTEMPTS, Math.max(0, attempts - (correct ? 1 : 0))),
        });
        if (!isTest) {
          const { data: previous } = await admin()
            .from('rumo_progress')
            .select('completed_days,total_points,recovery_days')
            .eq('user_id', user.id)
            .eq('week_id', rumoWeek.id)
            .eq('language_code', locale)
            .maybeSingle();
          const completedDays = Array.from(new Set([...(previous?.completed_days || []), stage])).sort((a, b) => a - b);
          const totalPoints = Number(previous?.total_points || 0) + (completedDays.includes(stage) && (previous?.completed_days || []).includes(stage) ? 0 : points);
          await admin().from('rumo_progress').upsert({
            user_id: user.id,
            week_id: rumoWeek.id,
            language_code: locale,
            completed_days: completedDays,
            recovery_days: previous?.recovery_days || [],
            total_points: Math.min(500, totalPoints),
            final_answer_unlocked: stage === 5,
            final_answer_correct: stage === 5 ? correct : null,
            updated_at: new Date().toISOString(),
          }, { onConflict: 'user_id,week_id,language_code' });
          if (stage === 5) await admin().from('rumo_results').upsert({
            user_id: user.id,
            week_id: rumoWeek.id,
            language_code: locale,
            total_points: Math.min(500, totalPoints),
            days_completed: completedDays.length,
            days_recovered: (previous?.recovery_days || []).length,
            final_answer_correct: correct,
          }, { onConflict: 'user_id,week_id,language_code' });
        }
      } catch (error) {
        console.error('Rumo score persistence failed', error);
      }
    }

    const correctOption = ended ? day.options.find((option) => option.id === day.answer) : null;
    return NextResponse.json({
      stage,
      attempt: attempts,
      correct,
      failed,
      ended,
      final: stage === 5,
      points,
      layer: ended ? day.layer : null,
      clue: ended ? day.clue[locale] : null,
      story: ended ? day.story[locale] : null,
      explanation: ended ? day.explanation[locale] : null,
      correctOption: correctOption ? { id: correctOption.id, label: correctOption.label[locale] } : null,
      nextStage: correct && stage < 5 ? stage + 1 : null,
      testMode: isTest,
    });
  } catch (error) {
    console.error('[api/rumo]', error);
    return NextResponse.json({ error: 'Não foi possível carregar o Rumo agora.' }, { status: 503 });
  }
}
