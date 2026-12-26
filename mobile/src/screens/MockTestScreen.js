import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { startTest, submitAttempt, evaluateGate } from '../api/client';
import { getStrings } from '../i18n/translations';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

export default function MockTestScreen({ userId, topic, count = 10, language = 'English', onCancel, onComplete }) {
  const t = getStrings(language);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [qIdx, setQIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [evaluating, setEvaluating] = useState(false);
  const qStartRef = useRef(Date.now());

  useEffect(() => {
    let mounted = true;
    async function begin() {
      setLoading(true);
      setError(null);
      try {
        const data = await startTest(userId, topic.id, count);
        if (mounted) {
          setSession(data);
          setQIdx(0);
          setFeedback(null);
          qStartRef.current = Date.now();
          setElapsedSec(0);
        }
      } catch (e) {
        if (mounted) setError(e.message || 'Could not start fresh test');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    begin();
    return () => {
      mounted = false;
    };
  }, [userId, topic.id, count]);

  useEffect(() => {
    if (!session || feedback || evaluating) return;
    const id = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - qStartRef.current) / 1000));
    }, 500);
    return () => clearInterval(id);
  }, [session, feedback, evaluating, qIdx]);

  const handleSelectOption = async (option) => {
    if (submitting || feedback || !session) return;
    const currentQ = session.questions[qIdx];
    const timeTaken = Math.max(0.5, (Date.now() - qStartRef.current) / 1000);
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await submitAttempt({
        user_id: userId,
        topic_id: topic.id,
        question_id: currentQ.id,
        session_id: session.session_id,
        selected_answer: option,
        time_taken_sec: Number(timeTaken.toFixed(2)),
      });
      setFeedback({ selected: option, ...res });
    } catch (e) {
      setSubmitError(e.message || 'Connection hiccup — tap your answer again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = async () => {
    if (!session) return;
    setSubmitError(null);
    if (qIdx + 1 < session.questions.length) {
      setQIdx(qIdx + 1);
      setFeedback(null);
      qStartRef.current = Date.now();
      setElapsedSec(0);
      return;
    }
    setEvaluating(true);
    try {
      const gateResult = await evaluateGate(userId, topic.id, session.session_id);
      onComplete(gateResult);
    } catch (e) {
      setSubmitError(e.message || 'Could not evaluate Mastery-Gate — tap button to retry.');
      setEvaluating(false);
    }
  };

  if (loading || evaluating) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#38BDF8" />
        <Text style={styles.loadingText}>
          {evaluating ? t.evaluatingGate : t.loadingQuestions}
        </Text>
      </View>
    );
  }

  if (error || !session) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error || 'Test error'}</Text>
        <TouchableOpacity style={styles.secondaryBtn} onPress={onCancel}>
          <Text style={styles.secondaryBtnText}>{t.backHome}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const currentQ = session.questions[qIdx];
  const totalQ = session.questions.length;
  const progressPct = Math.round(((qIdx + (feedback ? 1 : 0)) / totalQ) * 100);
  const target = session.target_sec_per_q;
  const timerColor =
    elapsedSec <= target * 0.75 ? '#10B981' : elapsedSec <= target ? '#F59E0B' : '#EF4444';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onCancel} style={styles.exitBtn}>
          <Text style={styles.exitText}>{t.exitMock}</Text>
        </TouchableOpacity>
        <Text style={styles.progressText}>
          Q {qIdx + 1} / {totalQ}
        </Text>
        <View style={[styles.timerPill, { borderColor: timerColor }]}>
          <Text style={[styles.timerText, { color: timerColor }]}>
            ⏱ {elapsedSec}s / {target}s
          </Text>
        </View>
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
      </View>

      <View style={styles.qCard}>
        <Text style={styles.tagText}>{currentQ.subconcept_tag.replace(/_/g, ' ').toUpperCase()}</Text>
        <Text style={styles.promptText}>{currentQ.prompt_text}</Text>
      </View>

      {submitError && (
        <View style={styles.inlineErrorBox}>
          <Text style={styles.inlineErrorText}>{submitError}</Text>
        </View>
      )}

      {currentQ.options.map((opt, idx) => {
        let optStyle = styles.optionBtn;
        let badgeStyle = styles.letterBadge;
        if (feedback) {
          if (opt === feedback.correct_answer) {
            optStyle = [styles.optionBtn, styles.optCorrect];
            badgeStyle = [styles.letterBadge, styles.badgeCorrect];
          } else if (opt === feedback.selected && !feedback.is_correct) {
            optStyle = [styles.optionBtn, styles.optWrong];
            badgeStyle = [styles.letterBadge, styles.badgeWrong];
          }
        }
        return (
          <TouchableOpacity
            key={`${currentQ.id}-${idx}`}
            style={optStyle}
            activeOpacity={0.8}
            disabled={Boolean(feedback) || submitting}
            onPress={() => handleSelectOption(opt)}
          >
            <View style={badgeStyle}>
              <Text style={styles.letterText}>{OPTION_LETTERS[idx] || idx + 1}</Text>
            </View>
            <Text style={styles.optionText}>{opt}</Text>
          </TouchableOpacity>
        );
      })}

      {submitting && (
        <View style={styles.submittingRow}>
          <ActivityIndicator size="small" color="#38BDF8" />
          <Text style={styles.submittingText}>Checking answer...</Text>
        </View>
      )}

      {feedback && (
        <View style={styles.feedbackCard}>
          <View style={styles.fbHeaderRow}>
            <Text style={[styles.fbTitle, { color: feedback.is_correct ? '#10B981' : '#EF4444' }]}>
              {feedback.is_correct
                ? feedback.guessed_flag
                  ? t.correctGuess
                  : t.correct
                : `${t.incorrect} (${feedback.error_type || 'concept'})`}
            </Text>
            <Text style={styles.fbMeta}>
              {t.liveMastery}: {Math.round(feedback.updated_mastery_score * 100)}%
            </Text>
          </View>
          <Text style={styles.fbShortcut}>{feedback.shortcut_steps}</Text>
          <TouchableOpacity style={styles.nextBtn} onPress={handleNext}>
            <Text style={styles.nextBtnText}>
              {qIdx + 1 < totalQ ? t.nextQuestion : t.seeResult}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1220' },
  content: { padding: 18, paddingBottom: 42 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#0B1220' },
  loadingText: { color: '#94A3B8', marginTop: 12, fontSize: 14, textAlign: 'center' },
  errorText: { color: '#FCA5A5', fontSize: 14, textAlign: 'center', marginBottom: 16 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  exitBtn: { paddingVertical: 4, paddingHorizontal: 6 },
  exitText: { color: '#94A3B8', fontSize: 13, fontWeight: '700' },
  progressText: { color: '#F8FAFC', fontSize: 15, fontWeight: '800' },
  timerPill: { borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: '#111C2E' },
  timerText: { fontSize: 12, fontWeight: '800' },
  progressTrack: {
    height: 6,
    backgroundColor: '#1E293B',
    borderRadius: 999,
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressFill: { height: '100%', backgroundColor: '#38BDF8', borderRadius: 999 },
  qCard: {
    backgroundColor: '#111C2E',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  tagText: { color: '#38BDF8', fontSize: 11, fontWeight: '800', letterSpacing: 0.6, marginBottom: 8 },
  promptText: { color: '#F8FAFC', fontSize: 17, lineHeight: 26, fontWeight: '700' },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111C2E',
    borderWidth: 1,
    borderColor: '#243247',
    borderRadius: 14,
    padding: 13,
    marginBottom: 10,
    gap: 12,
  },
  optCorrect: { borderColor: '#10B981', backgroundColor: '#064E3B' },
  optWrong: { borderColor: '#EF4444', backgroundColor: '#450A0A' },
  letterBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeCorrect: { backgroundColor: '#10B981' },
  badgeWrong: { backgroundColor: '#EF4444' },
  letterText: { color: '#F8FAFC', fontSize: 13, fontWeight: '800' },
  optionText: { color: '#F8FAFC', fontSize: 15, fontWeight: '600', flex: 1 },
  submittingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 6 },
  submittingText: { color: '#94A3B8', fontSize: 12 },
  feedbackCard: {
    backgroundColor: '#111C2E',
    borderRadius: 16,
    padding: 16,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  fbHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  fbTitle: { fontSize: 15, fontWeight: '800' },
  fbMeta: { color: '#38BDF8', fontSize: 12, fontWeight: '700' },
  fbShortcut: { color: '#CBD5E1', fontSize: 13.5, lineHeight: 20, marginBottom: 14 },
  nextBtn: { backgroundColor: '#38BDF8', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  nextBtnText: { color: '#082F49', fontSize: 14, fontWeight: '800' },
  secondaryBtn: { backgroundColor: '#1E293B', paddingHorizontal: 18, paddingVertical: 11, borderRadius: 10 },
  secondaryBtnText: { color: '#F8FAFC', fontWeight: '700' },
  inlineErrorBox: {
    backgroundColor: '#450A0A',
    borderColor: '#EF4444',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  inlineErrorText: { color: '#FCA5A5', fontSize: 13, fontWeight: '600' },
});
