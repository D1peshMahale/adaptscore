import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { getStrings } from '../i18n/translations';

export default function GateResultScreen({
  result,
  topic,
  language = 'English',
  onContinueNext,
  onWatchFixClip,
  onSpeedDrill,
  onRollback,
  onBackHome,
}) {
  const t = getStrings(language);
  const decision = result.decision;

  const badgeMap = {
    unlock: { label: t.gateUnlock, color: '#10B981', bg: '#052E16' },
    speed_drill: { label: t.gateSpeed, color: '#F59E0B', bg: '#451A03' },
    remediate_clip: { label: t.gateFix, color: '#38BDF8', bg: '#082F49' },
    rollback_prereq: { label: t.gatePrereq, color: '#F97316', bg: '#431407' },
    frustration_breaker: { label: t.gateBreaker, color: '#A78BFA', bg: '#2E1065' },
  };
  const badge = badgeMap[decision] || badgeMap.remediate_clip;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={[styles.badgeBox, { backgroundColor: badge.bg, borderColor: badge.color }]}>
        <Text style={[styles.badgeText, { color: badge.color }]}>{badge.label}</Text>
      </View>

      <Text style={styles.topicName}>{topic.name}</Text>
      <Text style={styles.message}>{result.message}</Text>

      <View style={styles.kpiRow}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>{t.scoreLabel}</Text>
          <Text style={styles.kpiValue}>
            {result.score}/{result.total_questions}
          </Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>{t.avgSpeedLabel}</Text>
          <Text style={styles.kpiValue}>{result.avg_sec_per_q}s</Text>
          <Text style={styles.kpiSub}>Target ≤ {result.target_sec_per_q}s</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>{t.masteryLabel}</Text>
          <Text style={styles.kpiValue}>{Math.round(result.mastery_score * 100)}%</Text>
        </View>
      </View>

      {result.weak_subconcept_tags?.length > 0 && (
        <View style={styles.weakBox}>
          <Text style={styles.weakTitle}>Weak Sub-Concepts Detected</Text>
          <View style={styles.pillsRow}>
            {result.weak_subconcept_tags.map((tag) => (
              <View key={tag} style={styles.weakPill}>
                <Text style={styles.weakPillText}>{tag.replace(/_/g, ' ')}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {decision === 'unlock' && result.next_topic_id && (
        <TouchableOpacity style={styles.primaryBtn} onPress={() => onContinueNext(result.next_topic_id)}>
          <Text style={styles.primaryBtnText}>{t.continueNext}</Text>
        </TouchableOpacity>
      )}

      {decision === 'speed_drill' && (
        <TouchableOpacity style={styles.amberBtn} onPress={() => onSpeedDrill(topic)}>
          <Text style={styles.amberBtnText}>{t.runSpeedDrill}</Text>
        </TouchableOpacity>
      )}

      {(decision === 'remediate_clip' || decision === 'frustration_breaker') && (
        <TouchableOpacity style={styles.skyBtn} onPress={() => onWatchFixClip(topic)}>
          <Text style={styles.skyBtnText}>{t.watchFixClip}</Text>
        </TouchableOpacity>
      )}

      {decision === 'rollback_prereq' && result.rollback_topic_id && (
        <TouchableOpacity style={styles.skyBtn} onPress={() => onRollback(result.rollback_topic_id)}>
          <Text style={styles.skyBtnText}>Reinforce Prerequisite →</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity style={styles.ghostBtn} onPress={onBackHome}>
        <Text style={styles.ghostBtnText}>{t.backHome}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1220' },
  content: { padding: 20, paddingBottom: 42 },
  badgeBox: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginBottom: 12,
  },
  badgeText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.6 },
  topicName: { color: '#F8FAFC', fontSize: 22, fontWeight: '800', marginBottom: 8 },
  message: { color: '#CBD5E1', fontSize: 14, lineHeight: 21, marginBottom: 20 },
  kpiRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  kpiCard: {
    flex: 1,
    backgroundColor: '#111C2E',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    alignItems: 'center',
  },
  kpiLabel: { color: '#94A3B8', fontSize: 11, fontWeight: '700', marginBottom: 4 },
  kpiValue: { color: '#F8FAFC', fontSize: 20, fontWeight: '800' },
  kpiSub: { color: '#64748B', fontSize: 10, marginTop: 2 },
  weakBox: {
    backgroundColor: '#111C2E',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 20,
  },
  weakTitle: { color: '#F59E0B', fontSize: 12, fontWeight: '800', marginBottom: 8 },
  pillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  weakPill: { backgroundColor: '#1E293B', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  weakPillText: { color: '#E2E8F0', fontSize: 12, fontWeight: '600' },
  primaryBtn: { backgroundColor: '#10B981', paddingVertical: 15, borderRadius: 14, alignItems: 'center', marginBottom: 10 },
  primaryBtnText: { color: '#052E16', fontSize: 15, fontWeight: '800' },
  amberBtn: { backgroundColor: '#F59E0B', paddingVertical: 15, borderRadius: 14, alignItems: 'center', marginBottom: 10 },
  amberBtnText: { color: '#451A03', fontSize: 15, fontWeight: '800' },
  skyBtn: { backgroundColor: '#38BDF8', paddingVertical: 15, borderRadius: 14, alignItems: 'center', marginBottom: 10 },
  skyBtnText: { color: '#082F49', fontSize: 15, fontWeight: '800' },
  ghostBtn: {
    borderWidth: 1,
    borderColor: '#334155',
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
  },
  ghostBtnText: { color: '#CBD5E1', fontSize: 14, fontWeight: '700' },
});
