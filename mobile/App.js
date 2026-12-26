import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Platform,
  Alert,
  StatusBar as RNStatusBar,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { getTopics } from './src/api/client';
import { API_BASE_URL } from './src/config';
import { loadStudentProfile, saveStudentProfile } from './src/storage/userStore';
import { getStrings } from './src/i18n/translations';
import LessonScreen from './src/screens/LessonScreen';
import MockTestScreen from './src/screens/MockTestScreen';
import GateResultScreen from './src/screens/GateResultScreen';
import RevisionScreen from './src/screens/RevisionScreen';

const LANGUAGES = ['English', 'Hindi', 'Marathi'];
const FILTERS = ['All', 'Quant', 'Reasoning'];

export default function App() {
  const [profile, setProfile] = useState(null);
  const [topics, setTopics] = useState([]);
  const [fromCache, setFromCache] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sectionFilter, setSectionFilter] = useState('All');

  const [activeTab, setActiveTab] = useState('roadmap');
  const [screen, setScreen] = useState('home');
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [mockCount, setMockCount] = useState(10);
  const [gateResult, setGateResult] = useState(null);

  const language = profile?.language || 'English';
  const t = getStrings(language);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const p = await loadStudentProfile();
      setProfile(p);
      const res = await getTopics();
      setTopics(res.topics);
      setFromCache(res.fromCache);
    } catch (e) {
      setError(`Cannot reach ${API_BASE_URL}. Tap Retry to reconnect.`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const cycleLanguage = async () => {
    if (!profile) return;
    const idx = LANGUAGES.indexOf(profile.language);
    const nextLang = LANGUAGES[(idx + 1) % LANGUAGES.length];
    const updated = await saveStudentProfile({ language: nextLang });
    setProfile(updated);
  };

  const openTopic = (topic) => {
    const isUnlocked = profile?.unlockedTopicIds?.includes(topic.id);
    if (!isUnlocked) {
      Alert.alert(t.lockedTitle, t.lockedBody);
      return;
    }
    setSelectedTopic(topic);
    setScreen('lesson');
  };

  const handleStartMock = (topic, count = 10) => {
    setSelectedTopic(topic);
    setMockCount(count);
    setScreen('mock');
  };

  const handleMockComplete = async (result) => {
    setGateResult(result);
    if (result.decision === 'unlock' && result.next_topic_id && profile) {
      const nextUnlocked = Array.from(new Set([...(profile.unlockedTopicIds || []), result.next_topic_id]));
      const updated = await saveStudentProfile({ unlockedTopicIds: nextUnlocked });
      setProfile(updated);
    }
    setScreen('result');
  };

  const openTopicById = (topicId) => {
    const found = topics.find((item) => item.id === topicId);
    if (found) {
      setSelectedTopic(found);
      setScreen('lesson');
    } else {
      setScreen('home');
    }
  };

  const filteredTopics = useMemo(() => {
    if (sectionFilter === 'All') return topics;
    return topics.filter((item) => item.section.toLowerCase() === sectionFilter.toLowerCase());
  }, [topics, sectionFilter]);

  const unlockedCount = profile?.unlockedTopicIds?.length || 0;
  const totalCount = topics.length || 10;
  const readinessPct = Math.min(100, Math.round((unlockedCount / totalCount) * 100));

  const renderTopic = ({ item }) => {
    const isUnlocked = profile?.unlockedTopicIds?.includes(item.id);
    const isQuant = item.section.toLowerCase() === 'quant';
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => openTopic(item)}
        style={[styles.card, !isUnlocked && styles.cardLocked]}
      >
        <View style={styles.cardHeader}>
          <View style={[styles.sectionPill, isQuant ? styles.quantPill : styles.reasonPill]}>
            <Text style={[styles.sectionBadge, isQuant ? styles.quantText : styles.reasonText]}>
              {item.section.toUpperCase()}
            </Text>
          </View>
          <Text style={[styles.statusBadge, isUnlocked ? styles.unlockedText : styles.lockedText]}>
            {isUnlocked ? `● ${t.unlockedBadge}` : `🔒 ${t.lockedBadge}`}
          </Text>
        </View>

        <Text style={styles.topicTitle}>
          {item.order_index}. {item.name}
        </Text>
        <Text style={styles.topicDesc}>{item.description}</Text>

        <View style={styles.cardFooter}>
          <Text style={styles.speedMeta}>
            ⏱ {t.targetSpeed}: ≤ {item.target_sec_per_q}s {t.perQ}
          </Text>
          {isUnlocked && <Text style={styles.ctaText}>{t.startTopic}</Text>}
        </View>
      </TouchableOpacity>
    );
  };

  if (screen === 'lesson' && selectedTopic && profile) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <LessonScreen
          userId={profile.userId}
          topic={selectedTopic}
          language={language}
          onBack={() => setScreen('home')}
          onStartMock={handleStartMock}
        />
      </View>
    );
  }

  if (screen === 'mock' && selectedTopic && profile) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <MockTestScreen
          userId={profile.userId}
          topic={selectedTopic}
          count={mockCount}
          language={language}
          onCancel={() => setScreen('home')}
          onComplete={handleMockComplete}
        />
      </View>
    );
  }

  if (screen === 'result' && gateResult && selectedTopic) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <GateResultScreen
          result={gateResult}
          topic={selectedTopic}
          language={language}
          onContinueNext={openTopicById}
          onWatchFixClip={(tp) => {
            setSelectedTopic(tp);
            setScreen('lesson');
          }}
          onSpeedDrill={(tp) => handleStartMock(tp, 10)}
          onRollback={openTopicById}
          onBackHome={() => setScreen('home')}
        />
      </View>
    );
  }

  const filterLabel = (f) =>
    f === 'All' ? t.filterAll : f === 'Quant' ? t.filterQuant : t.filterReasoning;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>AdaptScore</Text>
          <Text style={styles.subtitle}>{t.subtitle}</Text>
        </View>
        <TouchableOpacity style={styles.langBtn} onPress={cycleLanguage}>
          <Text style={styles.langBtnText}>🌐 {language}</Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'roadmap' && !loading && !error && (
        <View style={styles.dashboardCard}>
          <View style={styles.dashTop}>
            <View>
              <Text style={styles.dashTitle}>{t.readinessTitle}</Text>
              <Text style={styles.dashSub}>
                {unlockedCount} / {totalCount} {t.topicsLabel} {t.unlockedLabel}
              </Text>
            </View>
            <View style={styles.statusChip}>
              <View style={[styles.liveDot, fromCache && styles.cacheDot]} />
              <Text style={styles.liveText}>
                {fromCache ? t.offlineCache : t.liveConnected}
              </Text>
            </View>
          </View>
          <View style={styles.readinessTrack}>
            <View style={[styles.readinessFill, { width: `${readinessPct}%` }]} />
          </View>
          <View style={styles.filterRow}>
            {FILTERS.map((f) => (
              <TouchableOpacity
                key={f}
                onPress={() => setSectionFilter(f)}
                style={[styles.filterPill, sectionFilter === f && styles.filterPillActive]}
              >
                <Text style={[styles.filterText, sectionFilter === f && styles.filterTextActive]}>
                  {filterLabel(f)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {activeTab === 'revision' && profile ? (
        <RevisionScreen
          userId={profile.userId}
          topics={topics}
          language={language}
          onStartQuickCheck={(tp, c) => handleStartMock(tp, c)}
        />
      ) : loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#38BDF8" />
          <Text style={styles.connectingText}>{t.connecting}</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadData}>
            <Text style={styles.retryText}>Retry Connection</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredTopics}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderTopic}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} tintColor="#38BDF8" />}
        />
      )}

      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'roadmap' && styles.tabActive]}
          onPress={() => setActiveTab('roadmap')}
        >
          <Text style={[styles.tabText, activeTab === 'roadmap' && styles.tabTextActive]}>
            {t.tabRoadmap}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'revision' && styles.tabActive]}
          onPress={() => setActiveTab('revision')}
        >
          <Text style={[styles.tabText, activeTab === 'revision' && styles.tabTextActive]}>
            {t.tabRevision}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B1220',
    paddingTop: Platform.OS === 'android' ? (RNStatusBar.currentHeight || 28) + 8 : 50,
  },
  header: {
    paddingHorizontal: 18,
    paddingBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: { color: '#F8FAFC', fontSize: 25, fontWeight: '800', letterSpacing: -0.3 },
  subtitle: { color: '#94A3B8', fontSize: 12.5, marginTop: 2 },
  langBtn: {
    backgroundColor: '#111C2E',
    borderColor: '#38BDF8',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  langBtnText: { color: '#38BDF8', fontSize: 12, fontWeight: '800' },
  dashboardCard: {
    marginHorizontal: 16,
    marginBottom: 14,
    backgroundColor: '#111C2E',
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  dashTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  dashTitle: { color: '#F8FAFC', fontSize: 15, fontWeight: '800' },
  dashSub: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0B1220',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#10B981' },
  cacheDot: { backgroundColor: '#F59E0B' },
  liveText: { color: '#CBD5E1', fontSize: 11, fontWeight: '700' },
  readinessTrack: {
    height: 7,
    backgroundColor: '#1E293B',
    borderRadius: 999,
    overflow: 'hidden',
    marginBottom: 12,
  },
  readinessFill: { height: '100%', backgroundColor: '#10B981', borderRadius: 999 },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterPill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#0B1220',
    borderWidth: 1,
    borderColor: '#1E293B',
    alignItems: 'center',
  },
  filterPillActive: { backgroundColor: '#17253B', borderColor: '#38BDF8' },
  filterText: { color: '#94A3B8', fontSize: 12, fontWeight: '700' },
  filterTextActive: { color: '#38BDF8' },
  list: { paddingHorizontal: 16, paddingBottom: 24 },
  card: {
    backgroundColor: '#111C2E',
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#243247',
  },
  cardLocked: { opacity: 0.55 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  sectionPill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  quantPill: { backgroundColor: '#082F49' },
  reasonPill: { backgroundColor: '#2E1065' },
  sectionBadge: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.5 },
  quantText: { color: '#38BDF8' },
  reasonText: { color: '#C4B5FD' },
  statusBadge: { fontSize: 11, fontWeight: '800' },
  unlockedText: { color: '#10B981' },
  lockedText: { color: '#F59E0B' },
  topicTitle: { color: '#F8FAFC', fontSize: 16, fontWeight: '800', marginBottom: 4 },
  topicDesc: { color: '#94A3B8', fontSize: 13, lineHeight: 18, marginBottom: 10 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  speedMeta: { color: '#CBD5E1', fontSize: 12, fontWeight: '600' },
  ctaText: { color: '#38BDF8', fontSize: 12.5, fontWeight: '800' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  connectingText: { color: '#94A3B8', marginTop: 12, fontSize: 13 },
  errorText: { color: '#FCA5A5', textAlign: 'center', fontSize: 14, marginBottom: 16 },
  retryBtn: { backgroundColor: '#38BDF8', paddingHorizontal: 18, paddingVertical: 11, borderRadius: 10 },
  retryText: { color: '#082F49', fontWeight: '800' },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#09101E',
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    paddingVertical: 10,
    paddingHorizontal: 16,
    gap: 10,
  },
  tabBtn: { flex: 1, paddingVertical: 11, borderRadius: 12, alignItems: 'center' },
  tabActive: { backgroundColor: '#17253B', borderWidth: 1, borderColor: '#243247' },
  tabText: { color: '#94A3B8', fontSize: 13, fontWeight: '700' },
  tabTextActive: { color: '#38BDF8' },
});
