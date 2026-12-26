import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { getDueRevisions } from '../api/client';

export default function RevisionScreen({ userId, topics, onStartQuickCheck }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDue = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getDueRevisions(userId);
      setItems(data || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadDue();
  }, [loadDue]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#38BDF8" />
      </View>
    );
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => String(item.topic_id)}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={loadDue} tintColor="#38BDF8" />}
      ListEmptyComponent={
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>All Caught Up!</Text>
          <Text style={styles.emptyText}>
            No mastered topics are due for FSRS spaced repetition right now. Complete a topic gate on the Roadmap to schedule your first retention check.
          </Text>
        </View>
      }
      renderItem={({ item }) => {
        const fullTopic = topics.find((t) => t.id === item.topic_id);
        return (
          <View style={styles.card}>
            <Text style={styles.topicTitle}>{item.topic_name}</Text>
            <Text style={styles.meta}>
              Mastery: {Math.round(item.mastery_score * 100)}% • Due now
            </Text>
            {fullTopic && (
              <TouchableOpacity
                style={styles.checkBtn}
                onPress={() => onStartQuickCheck(fullTopic, 5)}
              >
                <Text style={styles.checkBtnText}>Start 3-Min Quick Check (5 Qs) →</Text>
              </TouchableOpacity>
            )}
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: 16, flexGrow: 1 },
  emptyCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 22,
    borderWidth: 1,
    borderColor: '#334155',
    marginTop: 24,
  },
  emptyTitle: { color: '#10B981', fontSize: 18, fontWeight: '800', marginBottom: 8 },
  emptyText: { color: '#CBD5E1', fontSize: 14, lineHeight: 20 },
  card: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  topicTitle: { color: '#F8FAFC', fontSize: 16, fontWeight: '800', marginBottom: 4 },
  meta: { color: '#94A3B8', fontSize: 12, marginBottom: 12 },
  checkBtn: { backgroundColor: '#38BDF8', paddingVertical: 11, borderRadius: 10, alignItems: 'center' },
  checkBtnText: { color: '#0F172A', fontWeight: '800', fontSize: 13 },
});
