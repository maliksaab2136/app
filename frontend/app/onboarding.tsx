import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BUILDING_OPTIONS = ['SaaS', 'AI', 'Web Dev', 'Mobile Apps', 'No-Code', 'FinTech'];
const ROLE_OPTIONS = ['Indie Hacker', 'Founder', 'Developer'];

export default function OnboardingScreen() {
  const [selectedBuilding, setSelectedBuilding] = useState<string[]>([]);
  const [selectedRole, setSelectedRole] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const router = useRouter();

  const toggleBuilding = (option: string) => {
    if (selectedBuilding.includes(option)) {
      setSelectedBuilding(selectedBuilding.filter((item) => item !== option));
    } else {
      setSelectedBuilding([...selectedBuilding, option]);
    }
  };

  const handleContinue = async () => {
    if (selectedBuilding.length === 0 || !selectedRole) {
      return;
    }

    setLoading(true);

    try {
      const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;
      
      // Save preferences to backend
      await fetch(`${BACKEND_URL}/api/preferences`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: user?.id,
          building: selectedBuilding,
          role: selectedRole,
        }),
      });

      // Save preferences locally
      await AsyncStorage.setItem(
        'preferences',
        JSON.stringify({
          building: selectedBuilding,
          role: selectedRole,
        })
      );

      // Navigate to dashboard
      router.replace('/dashboard');
    } catch (error) {
      console.error('Error saving preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Let's tailor your signal feed.</Text>
        <Text style={styles.subtitle}>Help us understand what you're building</Text>
      </View>

      {/* Question 1: What are you building? */}
      <View style={styles.section}>
        <Text style={styles.question}>What are you building?</Text>
        <Text style={styles.hint}>Select all that apply</Text>
        <View style={styles.chipsContainer}>
          {BUILDING_OPTIONS.map((option) => (
            <TouchableOpacity
              key={option}
              style={[
                styles.chip,
                selectedBuilding.includes(option) && styles.chipSelected,
              ]}
              onPress={() => toggleBuilding(option)}
            >
              <Text
                style={[
                  styles.chipText,
                  selectedBuilding.includes(option) && styles.chipTextSelected,
                ]}
              >
                {option}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Question 2: What is your role? */}
      <View style={styles.section}>
        <Text style={styles.question}>What is your role?</Text>
        <Text style={styles.hint}>Select one</Text>
        {ROLE_OPTIONS.map((option) => (
          <TouchableOpacity
            key={option}
            style={[
              styles.radioOption,
              selectedRole === option && styles.radioOptionSelected,
            ]}
            onPress={() => setSelectedRole(option)}
          >
            <View style={styles.radioCircle}>
              {selectedRole === option && <View style={styles.radioInner} />}
            </View>
            <Text
              style={[
                styles.radioText,
                selectedRole === option && styles.radioTextSelected,
              ]}
            >
              {option}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Continue Button */}
      <TouchableOpacity
        style={[
          styles.button,
          (selectedBuilding.length === 0 || !selectedRole || loading) &&
            styles.buttonDisabled,
        ]}
        onPress={handleContinue}
        disabled={selectedBuilding.length === 0 || !selectedRole || loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Continue to Dashboard</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    padding: 24,
    paddingTop: 60,
  },
  header: {
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
  section: {
    marginBottom: 32,
  },
  question: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  hint: {
    fontSize: 14,
    color: '#999',
    marginBottom: 16,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  chip: {
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderWidth: 2,
    borderColor: '#e0e0e0',
  },
  chipSelected: {
    backgroundColor: '#6366f1',
    borderColor: '#6366f1',
  },
  chipText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  chipTextSelected: {
    color: '#fff',
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#e0e0e0',
  },
  radioOptionSelected: {
    borderColor: '#6366f1',
    backgroundColor: '#f0f0ff',
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#999',
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#6366f1',
  },
  radioText: {
    fontSize: 16,
    color: '#666',
  },
  radioTextSelected: {
    color: '#1a1a1a',
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#6366f1',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
