import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { getNextLesson } from '../api/client';
import { API_BASE_URL } from '../config';
import { getStrings } from '../i18n/translations';

const SPEEDS = [
  { label: '0.85x', rate: 0.85 },
  { label: '1.0x', rate: 1.0 },
  { label: '1.25x', rate: 1.25 },
  { label: '1.5x', rate: 1.5 },
];

export default function LessonScreen({ userId, topic, language = 'English', onBack, onStartMock }) {
  const t = getStrings(language);
  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeClipIdx, setActiveClipIdx] = useState(0);
  const [speedIdx, setSpeedIdx] = useState(1);
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef(null);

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
          setVideoError(false);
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
          <Text style={styles.secondaryBtnText}>{t.backHome}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const clips = lesson.clips || [];
  const currentClip = clips[activeClipIdx];
  const currentSpeed = SPEEDS[speedIdx];

  const videoUri =
    currentClip?.video_url
      ? currentClip.video_url.startsWith('/')
        ? `${API_BASE_URL}${currentClip.video_url}`
        : currentClip.video_url
      : null;

  const modeLabel =
    lesson.mode === 'full_lesson'
      ? t.modeFull
      : lesson.mode === 'speed_drill'
      ? t.modeSpeed
      : t.modeFix;

  const modeColor =
    lesson.mode === 'full_lesson'
      ? '#38BDF8'
      : lesson.mode === 'speed_drill'
      ? '#10B981'
      : '#F59E0B';

  const handlePlaybackStatus = (status) => {
    if (status?.didJustFinish && activeClipIdx + 1 < clips.length) {
      setVideoError(false);
      setActiveClipIdx((idx) => idx + 1);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity onPress={onBack} style={styles.backRow}>
        <Text style={styles.backText}>{t.backRoadmap}</Text>
      </TouchableOpacity>

      <View style={[styles.modePill, { borderColor: modeColor }]}>
        <Text style={[styles.modeBadge, { color: modeColor }]}>{modeLabel}</Text>
      </View>
      <Text style={styles.title}>{topic.name}</Text>
      <Text style={styles.note}>{lesson.note}</Text>

      {lesson.mode !== 'speed_drill' && currentClip ? (
        <View style={styles.playerCard}>
          <View style={styles.playerTop}>
            <Text style={styles.clipCounter}>
              Clip {activeClipIdx + 1} / {clips.length} • {currentClip.duration_sec}s
            </Text>
            <TouchableOpacity
              style={styles.speedPill}
              onPress={() => setSpeedIdx((speedIdx + 1) % SPEEDS.length)}
            >
              <Text style={styles.speedText}>⚡ {currentSpeed.label}</Text>
            </TouchableOpacity>
          </View>

          {videoUri && !videoError ? (
            <View style={styles.videoWrapper}>
              <Video
                key={videoUri}
                ref={videoRef}
                source={{ uri: videoUri }}
                style={styles.videoPlayer}
                useNativeControls
                resizeMode={ResizeMode.CONTAIN}
                shouldPlay
                rate={currentSpeed.rate}
                shouldCorrectPitch
                onPlaybackStatusUpdate={handlePlaybackStatus}
                onError={() => setVideoError(true)}
              />
              <Text style={styles.videoCaption}>{t.videoStreaming}</Text>
            </View>
          ) : (
            <View style={styles.placeholderBox}>
              <Text style={styles.videoTag}>{currentClip.subconcept_tag.toUpperCase()}</Text>
              <Text style={styles.clipTitle}>{currentClip.title}</Text>
              <Text style={styles.videoHint}>{t.videoComingSoon}</Text>
            </View>
          )}

          <View style={styles.takeawayCard}>
            <Text style={styles.takeawayLabel}>{t.keyTakeaway}</Text>
            <Text style={styles.takeawayTitle}>{currentClip.title}</Text>
            <Text style={styles.clipBody}>{currentClip.explanation_text}</Text>
          </View>

          {clips.length > 1 && (
            <View style={styles.clipNav}>
              <TouchableOpacity
                disabled={activeClipIdx === 0}
                onPress={() => {
                  setVideoError(false);
                  setActiveClipIdx((i) => Math.max(0, i - 1));
                }}
                style={[styles.navBtn, activeClipIdx === 0 && styles.navDisabled]}
              >
                <Text style={styles.navBtnText}>{t.prevClip}</Text>
              </TouchableOpacity>
              <View style={styles.dotsRow}>
                {clips.map((c, idx) => (
                  <View
                    key={c.id}
                    style={[styles.dot, idx === activeClipIdx && styles.dotActive]}
                  />
                ))}
              </View>
              <TouchableOpacity
                disabled={activeClipIdx === clips.length - 1}
                onPress={() => {
                  setVideoError(false);
                  setActiveClipIdx((i) => Math.min(clips.length - 1, i + 1));
                }}
                style={[styles.navBtn, activeClipIdx === clips.length - 1 && styles.navDisabled]}
              >
                <Text style={styles.navBtnText}>{t.nextClip}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      ) : null}

      <TouchableOpacity style={styles.primaryBtn} onPress={() => onStartMock(topic, 10)}>
        <Text style={styles.primaryBtnText}>
          {lesson.mode === 'speed_drill' ? t.startSpeedDrill : t.startMock}
        </Text>
      </TouchableOpacity>
      <Text style={styles.targetInfo}>
        {t.passGateRule} {topic.target_sec_per_q}s {t.perQ}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1220' },
  content: { padding: 18, paddingBottom: 42 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#0B1220' },
  loadingText: { color: '#94A3B8', marginTop: 12, fontSize: 14 },
  errorText: { color: '#FCA5A5', fontSize: 14, textAlign: 'center', marginBottom: 16 },
  backRow: { marginBottom: 12 },
  backText: { color: '#38BDF8', fontSize: 14, fontWeight: '700' },
  modePill: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 8,
  },
  modeBadge: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  title: { color: '#F8FAFC', fontSize: 22, fontWeight: '800', marginBottom: 6 },
  note: { color: '#94A3B8', fontSize: 13, lineHeight: 19, marginBottom: 16 },
  playerCard: {
    backgroundColor: '#111C2E',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 20,
  },
  playerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  clipCounter: { color: '#CBD5E1', fontSize: 12, fontWeight: '700' },
  speedPill: {
    backgroundColor: '#0B1220',
    borderWidth: 1,
    borderColor: '#38BDF8',
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
  },
  speedText: { color: '#38BDF8', fontSize: 12, fontWeight: '800' },
  videoWrapper: {
    backgroundColor: '#020617',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#1E3A5F',
    marginBottom: 12,
  },
  videoPlayer: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#020617',
  },
  videoCaption: {
    color: '#64748B',
    fontSize: 11,
    textAlign: 'center',
    paddingVertical: 6,
    backgroundColor: '#09101E',
  },
  placeholderBox: {
    backgroundColor: '#09101E',
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1E3A5F',
    minHeight: 150,
    justifyContent: 'center',
    marginBottom: 12,
  },
  videoTag: { color: '#F59E0B', fontSize: 11, fontWeight: '800', marginBottom: 6 },
  clipTitle: { color: '#F8FAFC', fontSize: 17, fontWeight: '800', marginBottom: 8 },
  videoHint: { color: '#64748B', fontSize: 12 },
  takeawayCard: {
    backgroundColor: '#17253B',
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 3,
    borderLeftColor: '#38BDF8',
  },
  takeawayLabel: { color: '#38BDF8', fontSize: 11, fontWeight: '800', textTransform: 'uppercase', marginBottom: 4 },
  takeawayTitle: { color: '#F8FAFC', fontSize: 15, fontWeight: '700', marginBottom: 6 },
  clipBody: { color: '#CBD5E1', fontSize: 13.5, lineHeight: 20 },
  clipNav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  navBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  navDisabled: { opacity: 0.35 },
  navBtnText: { color: '#F8FAFC', fontWeight: '700', fontSize: 12 },
  dotsRow: { flexDirection: 'row', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#334155' },
  dotActive: { width: 18, backgroundColor: '#38BDF8' },
  primaryBtn: {
    backgroundColor: '#10B981',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#052E16', fontSize: 15, fontWeight: '800' },
  secondaryBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
  },
  secondaryBtnText: { color: '#F8FAFC', fontWeight: '700' },
  targetInfo: { color: '#94A3B8', fontSize: 12, textAlign: 'center', marginTop: 10 },
});
