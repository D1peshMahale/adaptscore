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

export default function MockTestScreen({ userId, topic, count = 10, onCancel, onComplete }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [qIdx, setQIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);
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

  const [submitError, setSubmitError] = useState(null);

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
          {evaluating ? 'Calculating BKT Mastery + Prelims Speed Gate...' : 'Generating fresh randomized questions...'}
        </Text>
      </View>
    );
  }

  if (error || !session) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error || 'Test error'}</Text>
        <TouchableOpacity style={styles.secondaryBtn} onPress={onCancel}>
          <Text style={styles.secondaryBtnText}>Back to Roadmap</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const currentQ = session.questions[qIdx];
  const target = session.target_sec_per_q;
  const timerColor =
    elapsedSec <= target * 0.75 ? '#10B981' : elapsedSec <= target ? '#F59E0B' : '#EF4444';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onCancel}>
          <Text style={styles.exitText}>✕ Exit</Text>
        </TouchableOpacity>
        <Text style={styles.progressText}>
          Q {qIdx + 1} / {session.questions.length}
        </Text>
        <View style={[styles.timerPill, { borderColor: timerColor }]}>
          <Text style={[styles.timerText, { color: timerColor }]}>
            {elapsedSec}s / {target}s
          </Text>
        </View>
      </View>

      <View style={styles.qCard}>
        <Text style={styles.tagText}>{currentQ.subconcept_tag.toUpperCase()}</Text>
        <Text style={styles.promptText}>{currentQ.prompt_text}</Text>
      </View>

      {submitError && (
        <View style={styles.inlineErrorBox}>
          <Text style={styles.inlineErrorText}>{submitError}</Text>
        </View>
      )}

      {currentQ.options.map((opt, idx) => {
        let optStyle = styles.optionBtn;
        if (feedback) {
          if (opt === feedback.correct_answer) optStyle = [styles.optionBtn, styles.optCorrect];
          else if (opt === feedback.selected && !feedback.is_correct) optStyle = [styles.optionBtn, styles.optWrong];
        }
        return (
          <TouchableOpacity
            key={`${currentQ.id}-${idx}`}
            style={optStyle}
            disabled={Boolean(feedback) || submitting}
            onPress={() => handleSelectOption(opt)}
          >
            <Text style={styles.optionText}>{opt}</Text>
          </TouchableOpacity>
        );
      })}

      {feedback && (
        <View style={styles.feedbackCard}>
          <Text style={[styles.fbTitle, { color: feedback.is_correct ? '#10B981' : '#EF4444' }]}>
            {feedback.is_correct
              ? feedback.guessed_flag
                ? 'Correct (Flagged as fast guess)'
                : 'Correct!'
              : `Incorrect (${feedback.error_type || 'concept'} miss)`}
          </Text>
          <Text style={styles.fbShortcut}>{feedback.shortcut_steps}</Text>
          <Text style={styles.fbMeta}>
            Live BKT Mastery: {Math.round(feedback.updated_mastery_score * 100)}%
          </Text>
          <TouchableOpacity style={styles.nextBtn} onPress={handleNext}>
            <Text style={styles.nextBtnText}>
              {qIdx + 1 < session.questions.length ? 'Next Question →' : 'See Mastery-Gate Result →'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  content: { padding: 18, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  loadingText: { color: '#94A3B8', marginTop: 12, fontSize: 14, textAlign: 'center' },
  errorText: { color: '#FCA5A5', fontSize: 14, textAlign: 'center', marginBottom: 16 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  exitText: { color: '#94A3B8', fontSize: 14, fontWeight: '700' },
  progressText: { color: '#F8FAFC', fontSize: 15, fontWeight: '800' },
  timerPill: { borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4 },
  timerText: { fontSize: 13, fontWeight: '800' },
  qCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  tagText: { color: '#38BDF8', fontSize: 11, fontWeight: '800', marginBottom: 8 },
  promptText: { color: '#F8FAFC', fontSize: 17, lineHeight: 25, fontWeight: '700' },
  optionBtn: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
  },
  optCorrect: { borderColor: '#10B981', backgroundColor: '#064E3B' },
  optWrong: { borderColor: '#EF4444', backgroundColor: '#450A0A' },
  optionText: { color: '#F8FAFC', fontSize: 15, fontWeight: '600' },
  feedbackCard: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 16,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#475569',
  },
  fbTitle: { fontSize: 15, fontWeight: '800', marginBottom: 6 },
  fbShortcut: { color: '#E2E8F0', fontSize: 13, lineHeight: 19, marginBottom: 8 },
  fbMeta: { color: '#38BDF8', fontSize: 12, fontWeight: '700', marginBottom: 12 },
  nextBtn: { backgroundColor: '#38BDF8', paddingVertical: 13, borderRadius: 12, alignItems: 'center' },
  nextBtnText: { color: '#0F172A', fontSize: 14, fontWeight: '800' },
  secondaryBtn: { backgroundColor: '#334155', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 },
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
