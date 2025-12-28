import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface SignalProps {
  signal: {
    id: string;
    skill_name: string;
    category: string;
    frequency: number;
    frustration: number;
    pay_intent: number;
    context: string;
    verdict: string;
  };
}

export default function SignalCard({ signal }: SignalProps) {
  const getVerdictColor = (verdict: string) => {
    switch (verdict) {
      case 'Build Solution':
        return '#8b5cf6'; // Purple
      case 'Learn This':
        return '#10b981'; // Green
      default:
        return '#9ca3af'; // Grey
    }
  };

  return (
    <View style={styles.card}>
      {/* Header Row */}
      <View style={styles.header}>
        <Text style={styles.skillName}>{signal.skill_name}</Text>
        <View style={[styles.categoryBadge, { backgroundColor: '#e0e7ff' }]}>
          <Text style={styles.categoryText}>{signal.category}</Text>
        </View>
      </View>

      {/* Pain Meters */}
      <View style={styles.metersContainer}>
        {/* Frequency */}
        <View style={styles.meterRow}>
          <Text style={styles.meterLabel}>Frequency</Text>
          <View style={styles.progressBarContainer}>
            <View
              style={[
                styles.progressBar,
                {
                  width: `${signal.frequency * 100}%`,
                  backgroundColor: '#3b82f6',
                },
              ]}
            />
          </View>
          <Text style={styles.meterValue}>
            {Math.round(signal.frequency * 100)}%
          </Text>
        </View>

        {/* Frustration */}
        <View style={styles.meterRow}>
          <Text style={styles.meterLabel}>Frustration</Text>
          <View style={styles.progressBarContainer}>
            <View
              style={[
                styles.progressBar,
                {
                  width: `${signal.frustration * 100}%`,
                  backgroundColor: '#ef4444',
                },
              ]}
            />
          </View>
          <Text style={styles.meterValue}>
            {Math.round(signal.frustration * 100)}%
          </Text>
        </View>

        {/* Pay Intent */}
        <View style={styles.meterRow}>
          <Text style={styles.meterLabel}>Pay Intent</Text>
          <View style={styles.progressBarContainer}>
            <View
              style={[
                styles.progressBar,
                {
                  width: `${signal.pay_intent * 100}%`,
                  backgroundColor: '#10b981',
                },
              ]}
            />
          </View>
          <Text style={styles.meterValue}>
            {Math.round(signal.pay_intent * 100)}%
          </Text>
        </View>
      </View>

      {/* Context Snippet */}
      <Text style={styles.context} numberOfLines={2}>
        {signal.context}
      </Text>

      {/* Verdict Badge */}
      <View style={styles.footer}>
        <View
          style={[
            styles.verdictBadge,
            { backgroundColor: getVerdictColor(signal.verdict) },
          ]}
        >
          <Text style={styles.verdictText}>{signal.verdict}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  skillName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a1a1a',
    flex: 1,
  },
  categoryBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4f46e5',
  },
  metersContainer: {
    marginBottom: 16,
  },
  meterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  meterLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#666',
    width: 80,
  },
  progressBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    overflow: 'hidden',
    marginHorizontal: 8,
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
  },
  meterValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
    width: 40,
    textAlign: 'right',
  },
  context: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 12,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  verdictBadge: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
  },
  verdictText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#fff',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
