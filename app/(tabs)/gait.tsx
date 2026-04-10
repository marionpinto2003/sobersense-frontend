import { API_GAIT } from '../../api';
import { useEffect, useState } from 'react';
import { ScrollView, View, Text, Pressable, Alert, StyleSheet } from 'react-native';
import { Accelerometer } from 'expo-sensors';
import { setGaitImpairedProb } from '../../globalState';

type AccelerometerPoint = {
  x: number;
  y: number;
  z: number;
};

type GaitPredictionResponse = {
  label: string;
  confidence_percent: number;
  sober_probability_percent: number;
  impaired_probability_percent: number;
  impaired_probability: number;
};

export default function GaitScreen() {
  const [isRecording, setIsRecording] = useState(false);
  const [data, setData] = useState<AccelerometerPoint[]>([]);
  const [time, setTime] = useState(0);
  const [result, setResult] = useState<GaitPredictionResponse | null>(null);

  useEffect(() => {
    let subscription: { remove: () => void } | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;

    if (isRecording) {
      Accelerometer.setUpdateInterval(100);

      subscription = Accelerometer.addListener((accelerometerData) => {
        setData((prev) => [...prev, accelerometerData]);
      });

      timer = setInterval(() => {
        setTime((prev) => prev + 1);
      }, 1000);
    }

    return () => {
      if (subscription) subscription.remove();
      if (timer) clearInterval(timer);
    };
  }, [isRecording]);

  const mean = (arr: number[]) => {
    if (arr.length === 0) return 0;
    return arr.reduce((a, b) => a + b, 0) / arr.length;
  };

  const std = (arr: number[]) => {
    if (arr.length === 0) return 0;
    const m = mean(arr);
    return Math.sqrt(arr.reduce((a, b) => a + (b - m) ** 2, 0) / arr.length);
  };

  const startRecording = () => {
    setResult(null);
    setData([]);
    setTime(0);
    setIsRecording(true);
  };

  const stopRecording = async () => {
    setIsRecording(false);

    if (data.length === 0) {
      Alert.alert('No data recorded');
      return;
    }

    const xValues = data.map((d) => d.x);
    const yValues = data.map((d) => d.y);
    const zValues = data.map((d) => d.z);

    const magnitudes = data.map((d) =>
      Math.sqrt(d.x * d.x + d.y * d.y + d.z * d.z)
    );

    const features = {
      mean_x: mean(xValues),
      mean_y: mean(yValues),
      mean_z: mean(zValues),
      std_x: std(xValues),
      std_y: std(yValues),
      std_z: std(zValues),
      mean_magnitude: mean(magnitudes),
      std_magnitude: std(magnitudes),
    };

    try {
      const response = await fetch(API_GAIT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(features),
      });

      const resultData = await response.json();

      if (!response.ok) {
        throw new Error(resultData?.detail || 'Gait prediction failed');
      }

      setResult(resultData);
      setGaitImpairedProb(resultData.impaired_probability_percent / 100);
    } catch (error: any) {
      console.error('Gait request failed:', error);
      Alert.alert('Error', error?.message ?? 'Could not connect to backend');
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <View style={styles.headerCard}>
        <Text style={styles.title}>Gait Test</Text>
        <Text style={styles.subtitle}>
          Walk in a straight line for 10–15 seconds with your phone in your pocket.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Recording</Text>
        <Text style={styles.metaText}>Recording time: {time}s</Text>
        <Text style={styles.metaText}>Data points captured: {data.length}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Actions</Text>

        <Pressable
          onPress={startRecording}
          disabled={isRecording}
          style={[styles.buttonDark, isRecording && styles.buttonDisabled]}
        >
          <Text style={styles.buttonText}>Start Recording</Text>
        </Pressable>

        <Pressable
          onPress={stopRecording}
          disabled={!isRecording}
          style={[styles.buttonLight, !isRecording && styles.buttonDisabledLight]}
        >
          <Text style={styles.buttonTextDark}>Stop & Analyze</Text>
        </Pressable>
      </View>

      {result && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Result</Text>

          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Label</Text>
            <Text style={styles.resultValue}>{result.label}</Text>
          </View>

          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Confidence</Text>
            <Text style={styles.resultValue}>{result.confidence_percent}%</Text>
          </View>

          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Sober probability</Text>
            <Text style={styles.resultValue}>{result.sober_probability_percent}%</Text>
          </View>

          <View style={styles.resultRowNoBorder}>
            <Text style={styles.resultLabel}>Impaired probability</Text>
            <Text style={styles.resultValue}>{result.impaired_probability_percent}%</Text>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F6F7FB',
  },
  container: {
    padding: 20,
    paddingTop: 56,
    paddingBottom: 40,
  },
  headerCard: {
    backgroundColor: '#111827',
    borderRadius: 22,
    padding: 24,
    marginBottom: 16,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    color: '#E5E7EB',
    fontSize: 15,
    lineHeight: 22,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 14,
  },
  metaText: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 6,
  },
  buttonDark: {
    backgroundColor: '#111827',
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 10,
  },
  buttonLight: {
    backgroundColor: '#F3F4F6',
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  buttonDisabled: {
    opacity: 0.55,
  },
  buttonDisabledLight: {
    opacity: 0.55,
  },
  buttonText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 15,
  },
  buttonTextDark: {
    color: '#111827',
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 15,
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  resultRowNoBorder: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  resultLabel: {
    fontSize: 15,
    color: '#374151',
  },
  resultValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
});
