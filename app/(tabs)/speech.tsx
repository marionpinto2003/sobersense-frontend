import * as DocumentPicker from 'expo-document-picker';
import { Audio } from 'expo-av';
import { setSpeechImpairedProb } from '../../globalState';
import { useState } from 'react';
import { API_SPEECH } from '../../api';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const API_URL = API_SPEECH;

type PredictionResponse = {
  label: string;
  confidence?: number;
  confidence_percent?: number;
  sober_probability?: number;
  impaired_probability?: number;
  sober_probability_percent?: number;
  impaired_probability_percent?: number;
};

export default function SpeechScreen() {
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);

  const uploadAudioFile = async (
    fileUri: string,
    fileName: string,
    mimeType: string
  ) => {
    try {
      setLoading(true);
      setResult(null);

      console.log('Uploading file:', { fileUri, fileName, mimeType });
      console.log('Speech API URL:', API_URL);

      const formData = new FormData();
      formData.append('file', {
        uri: fileUri,
        name: fileName,
        type: mimeType,
      } as any);

      const response = await fetch(API_URL, {
        method: 'POST',
        body: formData,
      });

      const text = await response.text();
      console.log('Speech raw response:', text);

      let data: any = {};
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(text || 'Invalid server response.');
      }

      if (!response.ok) {
        throw new Error(data?.detail || 'Upload failed.');
      }
      console.log('Parsed speech result:', data);
      setResult(data);

      if (typeof data.impaired_probability === 'number') {
        setSpeechImpairedProb(data.impaired_probability);
      } else if (typeof data.impaired_probability_percent === 'number') {
        setSpeechImpairedProb(data.impaired_probability_percent / 100);
      }
    } catch (error: any) {
      console.log('Speech upload error:', error);
      Alert.alert('Upload failed', error?.message ?? 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const pickAndUploadAudio = async () => {
    try {
      setResult(null);

      const fileResult = await DocumentPicker.getDocumentAsync({
        type: ['audio/wav', 'audio/x-wav', 'audio/m4a', 'audio/*'],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (fileResult.canceled) return;

      const file = fileResult.assets[0];

      if (!file?.uri) {
        Alert.alert('Error', 'Could not read selected file.');
        return;
      }

      const fileName = file.name ?? 'audio.wav';
      const mimeType = file.mimeType ?? 'audio/wav';

      setSelectedFileName(fileName);
      await uploadAudioFile(file.uri, fileName, mimeType);
    } catch (error: any) {
      console.log('Document picker error:', error);
      Alert.alert('Upload failed', error?.message ?? 'Something went wrong.');
    }
  };

  const startRecording = async () => {
    try {
      setResult(null);
      setSelectedFileName(null);
      setRecordingTime(0);

      const permission = await Audio.requestPermissionsAsync();

      if (!permission.granted) {
        Alert.alert('Microphone permission denied');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      recording.setOnRecordingStatusUpdate((status) => {
        if (status.isRecording) {
          setRecordingTime(Math.floor((status.durationMillis ?? 0) / 1000));
        }
      });

      recording.setProgressUpdateInterval(500);
      setRecording(recording);
      console.log('Recording started');
    } catch (err) {
      console.log('Failed to start recording:', err);
      Alert.alert('Failed to start recording');
    }
  };

  const stopRecording = async () => {
    try {
      if (!recording) {
        Alert.alert('No active recording');
        return;
      }

      setLoading(true);

      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();

      setRecording(null);

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });

      if (!uri) {
        setLoading(false);
        Alert.alert('Error', 'No recording file found');
        return;
      }

      console.log('Recorded URI:', uri);
      console.log('Sending recorded file to:', API_URL);

      setSelectedFileName('recording.m4a');
      await uploadAudioFile(uri, 'recording.m4a', 'audio/m4a');
    } catch (err) {
      console.log('Failed to stop and analyze recording:', err);
      setLoading(false);
      Alert.alert('Failed to stop and analyze recording');
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <View style={styles.headerCard}>
        <Text style={styles.title}>Speech Test</Text>
        <Text style={styles.subtitle}>
          Record a short voice sample or upload audio for testing.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Prompt</Text>
        <Text style={styles.promptText}>
          Say: "The quick brown fox jumps over the lazy dog."
        </Text>

        <Text style={styles.metaText}>Recording time: {recordingTime}s</Text>
        {selectedFileName && (
          <Text style={styles.metaText}>Selected file: {selectedFileName}</Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Actions</Text>

        <Pressable
          onPress={pickAndUploadAudio}
          disabled={loading || recording !== null}
          style={[styles.buttonDark, (loading || recording !== null) && styles.buttonDisabled]}
        >
          <Text style={styles.buttonText}>
            {loading ? 'Processing...' : 'Upload Audio'}
          </Text>
        </Pressable>

        <Pressable
          onPress={startRecording}
          disabled={loading || recording !== null}
          style={[styles.buttonMid, (loading || recording !== null) && styles.buttonDisabled]}
        >
          <Text style={styles.buttonText}>Start Recording</Text>
        </Pressable>

        <Pressable
          onPress={stopRecording}
          disabled={loading || recording === null}
          style={[
            styles.buttonLight,
            (loading || recording === null) && styles.buttonDisabledLight,
          ]}
        >
          <Text style={styles.buttonTextDark}>
            {loading ? 'Analyzing...' : 'Stop & Analyze'}
          </Text>
        </Pressable>

        {loading && (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="large" />
          </View>
        )}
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
            <Text style={styles.resultValue}>
              {result.confidence_percent ?? 0}%
            </Text>
          </View>

          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Sober probability</Text>
            <Text style={styles.resultValue}>
              {result.sober_probability_percent ?? 0}%
            </Text>
          </View>

          <View style={styles.resultRowNoBorder}>
            <Text style={styles.resultLabel}>Impaired probability</Text>
            <Text style={styles.resultValue}>
              {result.impaired_probability_percent ?? 0}%
            </Text>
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
    fontSize: 24,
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
    marginBottom: 14,
    color: '#111827',
  },
  promptText: {
    fontSize: 16,
    color: '#111827',
    lineHeight: 24,
    marginBottom: 12,
  },
  metaText: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  buttonDark: {
    backgroundColor: '#111827',
    paddingVertical: 14,
    borderRadius: 10,
    marginBottom: 10,
  },
  buttonMid: {
    backgroundColor: '#374151',
    paddingVertical: 14,
    borderRadius: 10,
    marginBottom: 10,
  },
  buttonLight: {
    backgroundColor: '#F3F4F6',
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonDisabledLight: {
    opacity: 0.6,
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
  loaderWrap: {
    marginTop: 16,
    alignItems: 'center',
  },
  resultRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  resultRowNoBorder: {
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  resultLabel: {
    fontSize: 15,
    color: '#374151',
    fontWeight: '600',
  },
  resultValue: {
    fontSize: 15,
    color: '#111827',
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'right',
  },
});
