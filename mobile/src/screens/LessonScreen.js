import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { getNextLesson } from '../api/client';

const SPEEDS = ['0.85x', '1.0x', '1.25x', '1.5x'];

export default function LessonScreen({ userId, topic, onBack, onStartMock }) {
  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeClipIdx, setActiveClipIdx] = useState(0);
  const [speedIdx, setSpeedIdx] = useState(1);

  useEffect(() => {
    let mounted = true;
    async function fetchLesson() {
      setLoading(true);
      setError(null);
      try {
        const data = await getNextLesson(userId, topic.id);
        if (mounted) {
          setLesson(data);
          setActiveClipIdx(0);
          if (data.teaching_pace === 'slow_micro') setSpeedIdx(0);
          else if (data.teaching_pace === 'shortcut_fast') setSpeedIdx(2);
          else setSpeedIdx(1);
        }
      } catch (e) {
        if (mounted) setError(e.message || 'Could not load lesson');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    fetchLesson();
    return () => {
      mounted = false;
    };
  }, [userId, topic.id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#38BDF8" />
        <Text style={styles.loadingText}>Preparing adaptive lesson...</Text>
      </View>
    );
  }

  if (error || !lesson) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error || 'Lesson unavailable'}</Text>
        <TouchableOpacity style={styles.secondaryBtn} onPress={onBack}>
          <Text style={styles.secondaryBtnText}>Back to Roadmap</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const clips = lesson.clips || [];
  const currentClip = clips[activeClipIdx];
  const modeLabel =
    lesson.mode === 'full_lesson'
      ? '1ST VISIT • FULL STITCHED LESSON'
      : lesson.mode === 'speed_drill'
      ? 'SPEED DRILL • NO VIDEO NEEDED'
      : '2ND+ VISIT • TARGETED 90s FIX CLIP';

  const modeColor =
    lesson.mode === 'full_lesson'
      ? '#38BDF8'
      : lesson.mode === 'speed_drill'
      ? '#10B981'
      : '#F59E0B';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity onPress={onBack} style={styles.backRow}>
        <Text style={styles.backText}>← Back to Roadmap</Text>
      </TouchableOpacity>

      <Text style={[styles.modeBadge, { color: modeColor }]}>{modeLabel}</Text>
      <Text style={styles.title}>{topic.name}</Text>
      <Text style={styles.note}>{lesson.note}</Text>

      {lesson.mode !== 'speed_drill' && currentClip ? (
        <View style={styles.playerCard}>
          <View style={styles.playerTop}>
            <Text style={styles.clipCounter}>
              Clip {activeClipIdx + 1} of {clips.length} • {currentClip.duration_sec}s
            </Text>
            <TouchableOpacity
              style={styles.speedPill}
              onPress={() => setSpeedIdx((speedIdx + 1) % SPEEDS.length)}
            >
              <Text style={styles.speedText}>Pace: {SPEEDS[speedIdx]}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.videoFrame}>
            <Text style={styles.videoTag}>{currentClip.subconcept_tag.toUpperCase()}</Text>
            <Text style={styles.clipTitle}>{currentClip.title}</Text>
            <Text style={styles.clipBody}>{currentClip.explanation_text}</Text>
            <Text style={styles.videoHint}>
              {currentClip.video_url
                ? 'HD Manim MP4 ready'
                : 'Interactive visual card (MP4 streams once uploaded in Step 7)'}
            </Text>
          </View>

          {clips.length > 1 && (
            <View style={styles.clipNav}>
              <TouchableOpacity
                disabled={activeClipIdx === 0}
                onPress={() => setActiveClipIdx((i) => Math.max(0, i - 1))}
                style={[styles.navBtn, activeClipIdx === 0 && styles.navDisabled]}
              >
                <Text style={styles.navBtnText}>Prev Clip</Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={activeClipIdx === clips.length - 1}
                onPress={() => setActiveClipIdx((i) => Math.min(clips.length - 1, i + 1))}
                style={[styles.navBtn, activeClipIdx === clips.length - 1 && styles.navDisabled]}
              >
                <Text style={styles.navBtnText}>Next Clip →</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      ) : null}

      <TouchableOpacity style={styles.primaryBtn} onPress={() => onStartMock(topic, 10)}>
        <Text style={styles.primaryBtnText}>
          {lesson.mode === 'speed_drill'
            ? 'Start 10-Q Timed Speed Drill →'
            : 'Take Instant 10-Question Mock →'}
        </Text>
      </TouchableOpacity>
      <Text style={styles.targetInfo}>
        Pass Gate: Score ≥ 8/10 AND average ≤ {topic.target_sec_per_q}s per question
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  content: { padding: 18, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  loadingText: { color: '#94A3B8', marginTop: 12, fontSize: 14 },
  errorText: { color: '#FCA5A5', fontSize: 14, textAlign: 'center', marginBottom: 16 },
  backRow: { marginBottom: 12 },
  backText: { color: '#38BDF8', fontSize: 14, fontWeight: '600' },
  modeBadge: { fontSize: 12, fontWeight: '800', letterSpacing: 0.6, marginBottom: 4 },
  title: { color: '#F8FAFC', fontSize: 22, fontWeight: '800', marginBottom: 6 },
  note: { color: '#CBD5E1', fontSize: 13, lineHeight: 19, marginBottom: 18 },
  playerCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 20,
  },
  playerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  clipCounter: { color: '#94A3B8', fontSize: 12, fontWeight: '700' },
  speedPill: {
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#38BDF8',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  speedText: { color: '#38BDF8', fontSize: 12, fontWeight: '700' },
  videoFrame: {
    backgroundColor: '#0B1220',
    borderRadius: 12,
    padding: 18,
    borderWidth: 1,
    borderColor: '#1E3A5F',
    minHeight: 180,
    justifyContent: 'center',
  },
  videoTag: { color: '#F59E0B', fontSize: 11, fontWeight: '800', marginBottom: 6 },
  clipTitle: { color: '#F8FAFC', fontSize: 18, fontWeight: '800', marginBottom: 10 },
  clipBody: { color: '#E2E8F0', fontSize: 14, lineHeight: 21, marginBottom: 14 },
  videoHint: { color: '#64748B', fontSize: 11, fontStyle: 'italic' },
  clipNav: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 },
  navBtn: {
    backgroundColor: '#334155',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
  },
  navDisabled: { opacity: 0.35 },
  navBtnText: { color: '#F8FAFC', fontWeight: '700', fontSize: 13 },
  primaryBtn: {
    backgroundColor: '#10B981',
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#052E16', fontSize: 15, fontWeight: '800' },
  secondaryBtn: {
    backgroundColor: '#334155',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  secondaryBtnText: { color: '#F8FAFC', fontWeight: '700' },
  targetInfo: { color: '#94A3B8', fontSize: 12, textAlign: 'center', marginTop: 10 },
});
