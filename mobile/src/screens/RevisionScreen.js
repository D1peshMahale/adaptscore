import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { getDueRevisions } from '../api/client';
import { getStrings } from '../i18n/translations';

export default function RevisionScreen({ userId, topics, language = 'English', onStartQuickCheck }) {
  const t = getStrings(language);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await getDueRevisions(userId);
        if (mounted) setItems(data);
      } catch (e) {
        if (mounted) setError(e.message || 'Could not load revision queue');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [userId]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#38BDF8" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>{t.revisionHeader}</Text>
      <Text style={styles.sub}>{t.revisionSub}</Text>

      {items.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>✓</Text>
          <Text style={styles.emptyText}>{t.revisionEmpty}</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.topic_id)}
          renderItem={({ item }) => {
            const topicObj = topics.find((x) => x.id === item.topic_id) || {
              id: item.topic_id,
              name: item.topic_name,
              target_sec_per_q: 45,
            };
            return (
              <View style={styles.card}>
                <View style={styles.cardLeft}>
                  <Text style={styles.topicName}>{item.topic_name}</Text>
                  <Text style={styles.meta}>
                    {t.masteryLabel}: {Math.round(item.mastery_score * 100)}%
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.checkBtn}
                  onPress={() => onStartQuickCheck(topicObj, 5)}
                >
                  <Text style={styles.checkBtnText}>{t.quickCheck}</Text>
                </TouchableOpacity>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 6 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  header: { color: '#F8FAFC', fontSize: 19, fontWeight: '800', marginBottom: 4 },
  sub: { color: '#94A3B8', fontSize: 13, lineHeight: 19, marginBottom: 16 },
  emptyCard: {
    backgroundColor: '#111C2E',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#1E293B',
    alignItems: 'center',
  },
  emptyIcon: { color: '#10B981', fontSize: 28, fontWeight: '800', marginBottom: 8 },
  emptyText: { color: '#CBD5E1', fontSize: 14, textAlign: 'center', lineHeight: 20 },
  card: {
    backgroundColor: '#111C2E',
    borderRadius: 14,
    padding: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardLeft: { flex: 1 },
  topicName: { color: '#F8FAFC', fontSize: 15, fontWeight: '700', marginBottom: 4 },
  meta: { color: '#38BDF8', fontSize: 12, fontWeight: '600' },
  checkBtn: { backgroundColor: '#10B981', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10 },
  checkBtnText: { color: '#052E16', fontSize: 12, fontWeight: '800' },
  errorText: { color: '#FCA5A5', textAlign: 'center', fontSize: 14 },
});
