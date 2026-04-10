import { useState } from 'react';
import { ScrollView, View, Text, Pressable, Alert, Linking, StyleSheet } from 'react-native';
import { lastSpeechImpairedProb, lastGaitImpairedProb } from '../../globalState';
import { API_FINAL } from '../../api';
import { getCurrentUser, getEmergencyContactForUser } from '../../storage';

export default function TestScreen() {
  const [finalResult, setFinalResult] = useState<any>(null);

  const sendFinalPrediction = async () => {
    if (lastSpeechImpairedProb === null || lastGaitImpairedProb === null) {
      Alert.alert('Error', 'Run both speech and gait tests first.');
      return;
    }

    try {
      const response = await fetch(API_FINAL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          speech_impaired_prob: lastSpeechImpairedProb,
          gait_impaired_prob: lastGaitImpairedProb,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.detail || 'Could not get final prediction');
      }

      setFinalResult(data);
    } catch (error: any) {
      Alert.alert('Error', error?.message ?? 'Could not get final prediction');
    }
  };

  const sendEmergencySMS = async () => {
    const user = await getCurrentUser();
    if (!user) {
       Alert.alert('No user', 'Please log in first.');
       return;
    }

    const contact = await getEmergencyContactForUser(user.email);
    if (!contact) {
      Alert.alert('No contact saved', 'Please set up an emergency contact first.');
      return;
    }

    const smsUrl = `sms:${contact.phone}?body=${encodeURIComponent(contact.message)}`;
    const canOpen = await Linking.canOpenURL(smsUrl);

    if (!canOpen) {
      Alert.alert('Error', 'Could not open SMS app.');
      return;
    }

    await Linking.openURL(smsUrl);
  };

  const getLabelColor = () => {
    if (!finalResult) return '#111827';
    if (finalResult.final_label === 'likely sober') return '#15803D';
    if (finalResult.final_label === 'inconclusive') return '#D97706';
    if (finalResult.final_label === 'likely impaired') return '#B91C1C';
    return '#111827';
  };

  const getResultCardStyle = () => {
    if (!finalResult) return styles.card;
    if (finalResult.final_label === 'likely sober') {
      return [styles.card, styles.resultCardSober];
    }
    if (finalResult.final_label === 'inconclusive') {
      return [styles.card, styles.resultCardInconclusive];
    }
    if (finalResult.final_label === 'likely impaired') {
      return [styles.card, styles.resultCardImpaired];
    }
    return styles.card;
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <View style={styles.headerCard}>
        <Text style={styles.title}>Combined Result</Text>
        <Text style={styles.subtitle}>
          Speech and gait probabilities are combined into one weighted impairment estimate.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Current Inputs</Text>

        <View style={styles.resultRow}>
          <Text style={styles.resultLabel}>Speech impaired probability</Text>
          <Text style={styles.resultValue}>
            {lastSpeechImpairedProb !== null
              ? `${(lastSpeechImpairedProb * 100).toFixed(1)}%`
              : 'Not available'}
          </Text>
        </View>

        <View style={styles.resultRowNoBorder}>
          <Text style={styles.resultLabel}>Gait impaired probability</Text>
          <Text style={styles.resultValue}>
            {lastGaitImpairedProb !== null
              ? `${(lastGaitImpairedProb * 100).toFixed(1)}%`
              : 'Not available'}
          </Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Action</Text>

        <Pressable onPress={sendFinalPrediction} style={styles.buttonDark}>
          <Text style={styles.buttonText}>Get Final Result</Text>
        </Pressable>
      </View>

      {finalResult && (
        <View style={getResultCardStyle()}>
          <Text style={styles.sectionTitle}>Final Result</Text>

          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Speech impaired</Text>
            <Text style={styles.resultValue}>
              {(lastSpeechImpairedProb! * 100).toFixed(1)}%
            </Text>
          </View>

          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Gait impaired</Text>
            <Text style={styles.resultValue}>
              {(lastGaitImpairedProb! * 100).toFixed(1)}%
            </Text>
          </View>

          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Final impaired probability</Text>
            <Text style={styles.resultValue}>
              {finalResult.final_impaired_percent}%
            </Text>
          </View>

          <View style={styles.resultRowNoBorder}>
            <Text style={styles.resultLabel}>Final label</Text>
            <Text style={[styles.resultValue, { color: getLabelColor() }]}>
              {finalResult.final_label}
            </Text>
          </View>

          <Text style={styles.infoText}>
            Weighted result: 70% speech, 30% gait.
          </Text>

          <Text style={styles.infoTextSmall}>
            40–60% range is treated as inconclusive.
          </Text>

          {finalResult.final_label === 'likely impaired' && (
            <>
              <Text style={styles.warningText}>
                You may not be safe to drive. Consider using a taxi or contacting a friend.
              </Text>

              <Pressable onPress={sendEmergencySMS} style={styles.buttonDanger}>
                <Text style={styles.buttonText}>Send Alert</Text>
              </Pressable>
            </>
          )}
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
  resultCardSober: {
    borderColor: '#86EFAC',
    backgroundColor: '#F0FDF4',
  },
  resultCardInconclusive: {
    borderColor: '#FCD34D',
    backgroundColor: '#FFFBEB',
  },
  resultCardImpaired: {
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 14,
  },
  buttonDark: {
    backgroundColor: '#111827',
    paddingVertical: 14,
    borderRadius: 12,
  },
  buttonDanger: {
    backgroundColor: '#DC2626',
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 16,
  },
  buttonText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 15,
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    gap: 12,
  },
  resultRowNoBorder: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 12,
  },
  resultLabel: {
    flex: 1,
    fontSize: 15,
    color: '#374151',
  },
  resultValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'right',
  },
  infoText: {
    textAlign: 'center',
    fontSize: 14,
    marginTop: 12,
    color: '#4B5563',
  },
  infoTextSmall: {
    textAlign: 'center',
    fontSize: 14,
    marginTop: 4,
    color: '#4B5563',
  },
  warningText: {
    textAlign: 'center',
    fontSize: 14,
    marginTop: 12,
    color: '#B91C1C',
    lineHeight: 20,
  },
});

