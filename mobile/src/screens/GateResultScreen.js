import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';

const DECISION_STYLE = {
  unlock: { label: 'MASTERY GATE UNLOCKED', color: '#10B981', bg: '#064E3B' },
  speed_drill: { label: 'ACCURATE — SPEED DRILL NEEDED', color: '#38BDF8', bg: '#0C4A6E' },
  remediate_clip: { label: 'WATCH TARGETED 90s FIX CLIP', color: '#F59E0B', bg: '#451A03' },
  rollback_prereq: { label: 'REINFORCE PREREQUISITE FIRST', color: '#EF4444', bg: '#450A0A' },
  frustration_breaker: { label: '3-FAIL BREAKER ACTIVATED', color: '#A855F7', bg: '#3B0764' },
};

export default function GateResultScreen({
  result,
  topic,
  onContinueNext,
  onWatchFixClip,
  onSpeedDrill,
  onRollback,
  onBackHome,
}) {
  const meta = DECISION_STYLE[result.decision] || DECISION_STYLE.remediate_clip;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={[styles.banner, { backgroundColor: meta.bg, borderColor: meta.color }]}>
        <Text style={[styles.bannerLabel, { color: meta.color }]}>{meta.label}</Text>
        <Text style={styles.scoreBig}>
          {result.score} / {result.total_questions}
        </Text>
        <Text style={styles.topicName}>{topic.name}</Text>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Avg Speed</Text>
          <Text style={styles.statValue}>{result.avg_sec_per_q}s / Q</Text>
          <Text style={styles.statSub}>Target ≤ {result.target_sec_per_q}s</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>BKT Mastery</Text>
          <Text style={styles.statValue}>{Math.round(result.mastery_score * 100)}%</Text>
          <Text style={styles.statSub}>Fail streak: {result.fail_streak}</Text>
        </View>
      </View>

      <View style={styles.msgCard}>
        <Text style={styles.msgText}>{result.message}</Text>
        {result.weak_subconcept_tags?.length > 0 && (
          <Text style={styles.weakText}>
            Focus sub-concepts: {result.weak_subconcept_tags.join(', ')}
          </Text>
        )}
        {result.fsrs_due_at && (
          <Text style={styles.fsrsText}>
            Next FSRS Revision: {new Date(result.fsrs_due_at).toLocaleDateString()}
          </Text>
        )}
      </View>

      {result.decision === 'unlock' && result.next_topic_id && (
        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: '#10B981' }]}
          onPress={() => onContinueNext(result.next_topic_id)}
        >
          <Text style={styles.primaryBtnText}>Start Next Unlocked Topic →</Text>
        </TouchableOpacity>
      )}

      {result.decision === 'speed_drill' && (
        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: '#38BDF8' }]}
          onPress={() => onSpeedDrill(topic)}
        >
          <Text style={styles.primaryBtnText}>Launch Timed Speed Drill (No Video) →</Text>
        </TouchableOpacity>
      )}

      {(result.decision === 'remediate_clip' || result.decision === 'frustration_breaker') && (
        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: '#F59E0B' }]}
          onPress={() => onWatchFixClip(topic)}
        >
          <Text style={styles.primaryBtnText}>Watch 90s Fix Clip & Retake Fresh Mock →</Text>
        </TouchableOpacity>
      )}

      {result.decision === 'rollback_prereq' && result.rollback_topic_id && (
        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: '#EF4444' }]}
          onPress={() => onRollback(result.rollback_topic_id)}
        >
          <Text style={[styles.primaryBtnText, { color: '#FFFFFF' }]}>
            Review Prerequisite Foundation →
          </Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity style={styles.secondaryBtn} onPress={onBackHome}>
        <Text style={styles.secondaryBtnText}>Back to Topic Roadmap</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  content: { padding: 18, paddingBottom: 40 },
  banner: {
    borderRadius: 16,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1.5,
    marginBottom: 16,
  },
  bannerLabel: { fontSize: 12, fontWeight: '800', letterSpacing: 0.7, marginBottom: 6 },
  scoreBig: { color: '#F8FAFC', fontSize: 44, fontWeight: '900' },
  topicName: { color: '#CBD5E1', fontSize: 14, marginTop: 4, fontWeight: '600' },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  statBox: {
    flex: 1,
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  statLabel: { color: '#94A3B8', fontSize: 12, fontWeight: '700' },
  statValue: { color: '#F8FAFC', fontSize: 22, fontWeight: '800', marginTop: 4 },
  statSub: { color: '#64748B', fontSize: 11, marginTop: 2 },
  msgCard: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 20,
  },
  msgText: { color: '#E2E8F0', fontSize: 14, lineHeight: 20 },
  weakText: { color: '#F59E0B', fontSize: 12, fontWeight: '700', marginTop: 10 },
  fsrsText: { color: '#38BDF8', fontSize: 12, fontWeight: '700', marginTop: 6 },
  primaryBtn: { paddingVertical: 15, borderRadius: 14, alignItems: 'center', marginBottom: 12 },
  primaryBtnText: { color: '#0F172A', fontSize: 15, fontWeight: '800' },
  secondaryBtn: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#475569',
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
  },
  secondaryBtnText: { color: '#E2E8F0', fontSize: 14, fontWeight: '700' },
});
