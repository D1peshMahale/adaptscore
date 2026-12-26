import React, { useEffect, useState, useCallback } from 'react';
import {
  SafeAreaView,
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
import LessonScreen from './src/screens/LessonScreen';
import MockTestScreen from './src/screens/MockTestScreen';
import GateResultScreen from './src/screens/GateResultScreen';
import RevisionScreen from './src/screens/RevisionScreen';

const LANGUAGES = ['English', 'Hindi', 'Marathi'];

export default function App() {
  const [profile, setProfile] = useState(null);
  const [topics, setTopics] = useState([]);
  const [fromCache, setFromCache] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Navigation state: 'roadmap' | 'revision' | 'lesson' | 'mock' | 'result'
  const [activeTab, setActiveTab] = useState('roadmap');
  const [screen, setScreen] = useState('home');
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [mockCount, setMockCount] = useState(10);
  const [gateResult, setGateResult] = useState(null);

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
      setError(`Cannot reach ${API_BASE_URL}. Keep FastAPI + tunnel running and tap Retry.`);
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
      Alert.alert(
        'Mastery-Gate Locked',
        'Pass the previous topic gate (Score ≥ 8/10 within Prelims target speed) to unlock this topic.'
      );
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
    const t = topics.find((item) => item.id === topicId);
    if (t) {
      setSelectedTopic(t);
      setScreen('lesson');
    } else {
      setScreen('home');
    }
  };

  const renderTopic = ({ item }) => {
    const isUnlocked = profile?.unlockedTopicIds?.includes(item.id);
    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => openTopic(item)}
        style={[styles.card, !isUnlocked && styles.cardLocked]}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.sectionBadge}>{item.section.toUpperCase()}</Text>
          <Text style={[styles.statusBadge, isUnlocked ? styles.unlockedText : styles.lockedText]}>
            {isUnlocked ? 'UNLOCKED • TAP TO START' : 'LOCKED GATE'}
          </Text>
        </View>
        <Text style={styles.topicTitle}>
          {item.order_index}. {item.name}
        </Text>
        <Text style={styles.topicDesc}>{item.description}</Text>
        <Text style={styles.speedMeta}>Prelims Target Speed: {'<='} {item.target_sec_per_q}s / Q</Text>
      </TouchableOpacity>
    );
  };

  // Sub-screens (Lesson / Mock / Gate Result)
  if (screen === 'lesson' && selectedTopic && profile) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <LessonScreen
          userId={profile.userId}
          topic={selectedTopic}
          onBack={() => setScreen('home')}
          onStartMock={handleStartMock}
        />
      </SafeAreaView>
    );
  }

  if (screen === 'mock' && selectedTopic && profile) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <MockTestScreen
          userId={profile.userId}
          topic={selectedTopic}
          count={mockCount}
          onCancel={() => setScreen('home')}
          onComplete={handleMockComplete}
        />
      </SafeAreaView>
    );
  }

  if (screen === 'result' && gateResult && selectedTopic) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <GateResultScreen
          result={gateResult}
          topic={selectedTopic}
          onContinueNext={openTopicById}
          onWatchFixClip={(t) => {
            setSelectedTopic(t);
            setScreen('lesson');
          }}
          onSpeedDrill={(t) => handleStartMock(t, 10)}
          onRollback={openTopicById}
          onBackHome={() => setScreen('home')}
        />
      </SafeAreaView>
    );
  }

  // Main Home (Roadmap + Daily Revision Tabs)
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>AdaptScore</Text>
          <Text style={styles.subtitle}>IBPS & SBI Prelims Mastery-Gate</Text>
        </View>
        <TouchableOpacity style={styles.langBtn} onPress={cycleLanguage}>
          <Text style={styles.langBtnText}>{profile?.language || 'English'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statusRow}>
        <Text style={styles.statusInfo}>
          {loading
            ? 'Connecting to AdaptScore backend...'
            : error
            ? 'Offline — Backend not reachable'
            : fromCache
            ? 'Loaded from offline cache'
            : `Live API Connected • ${topics.length} Topics`}
        </Text>
      </View>

      {activeTab === 'revision' && profile ? (
        <RevisionScreen
          userId={profile.userId}
          topics={topics}
          onStartQuickCheck={(t, c) => handleStartMock(t, c)}
        />
      ) : loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#38BDF8" />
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
          data={topics}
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
            Roadmap
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'revision' && styles.tabActive]}
          onPress={() => setActiveTab('revision')}
        >
          <Text style={[styles.tabText, activeTab === 'revision' && styles.tabTextActive]}>
            Daily Revision
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight || 24 : 0,
  },
  header: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: { color: '#F8FAFC', fontSize: 24, fontWeight: '800' },
  subtitle: { color: '#94A3B8', fontSize: 13, marginTop: 2 },
  langBtn: {
    backgroundColor: '#1E293B',
    borderColor: '#38BDF8',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  langBtnText: { color: '#38BDF8', fontSize: 12, fontWeight: '700' },
  statusRow: { paddingHorizontal: 18, paddingBottom: 10 },
  statusInfo: { color: '#10B981', fontSize: 12, fontWeight: '600' },
  list: { paddingHorizontal: 16, paddingBottom: 24 },
  card: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardLocked: { opacity: 0.6 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  sectionBadge: { color: '#38BDF8', fontSize: 11, fontWeight: '700' },
  statusBadge: { fontSize: 11, fontWeight: '700' },
  unlockedText: { color: '#10B981' },
  lockedText: { color: '#F59E0B' },
  topicTitle: { color: '#F8FAFC', fontSize: 16, fontWeight: '700', marginBottom: 4 },
  topicDesc: { color: '#CBD5E1', fontSize: 13, lineHeight: 18, marginBottom: 8 },
  speedMeta: { color: '#94A3B8', fontSize: 12, fontWeight: '600' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  errorText: { color: '#FCA5A5', textAlign: 'center', fontSize: 14, marginBottom: 16 },
  retryBtn: { backgroundColor: '#38BDF8', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 },
  retryText: { color: '#0F172A', fontWeight: '700' },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#0B1220',
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    paddingVertical: 10,
    paddingHorizontal: 16,
    gap: 10,
  },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  tabActive: { backgroundColor: '#1E293B' },
  tabText: { color: '#94A3B8', fontSize: 13, fontWeight: '700' },
  tabTextActive: { color: '#38BDF8' },
});
