import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { GEOFENCE_TASK_NAME } from '../../geofenceTask';
import { getCurrentUser, getEmergencyContactForUser } from '../../storage';

export default function HomeScreen() {
  const router = useRouter();
  const [contactReady, setContactReady] = useState(false);
  const [contactName, setContactName] = useState('');

  useEffect(() => {
    setupGeofence();
    refreshContactStatus();
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshContactStatus();
    }, [])
  );

  async function refreshContactStatus() {
    const user = await getCurrentUser();

    if (!user) {
      setContactReady(false);
      setContactName('');
      return;
    }

    const savedContact = await getEmergencyContactForUser(user.email);

    if (savedContact) {
      setContactReady(true);
      setContactName(savedContact.name || '');
    } else {
      setContactReady(false);
      setContactName('');
    }
  }

  async function setupGeofence() {
    try {
      const fg = await Location.requestForegroundPermissionsAsync();
      if (fg.status !== 'granted') {
        console.log('Foreground location denied');
        return;
      }

      const bg = await Location.requestBackgroundPermissionsAsync();
      if (bg.status !== 'granted') {
        console.log('Background location denied');
        return;
      }

      await Notifications.requestPermissionsAsync();

      const regions = [
        {
          identifier: 'Test Bar Area',
          latitude: 51.5057,
          longitude: -0.2242,
          radius: 100,
          notifyOnEnter: true,
          notifyOnExit: false,
        },
      ];

      await Location.startGeofencingAsync(GEOFENCE_TASK_NAME, regions);
      console.log('Geofence registered');
    } catch (error) {
      console.log('Geofence error:', error);
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <View style={styles.heroCard}>
        <Text style={styles.eyebrow}>Multimodal impairment detection</Text>
        <Text style={styles.title}>SoberSense</Text>
        <Text style={styles.subtitle}>
          A mobile prototype that estimates alcohol impairment using speech and gait analysis.
        </Text>

        <View style={styles.heroActions}>
          <Pressable
            style={styles.secondaryButton}
            onPress={() => router.push('/profile')}
          >
            <Text style={styles.secondaryButtonText}>Open Profile</Text>
          </Pressable>

          <Pressable
            style={styles.primaryButton}
            onPress={() => router.push('/speech')}
          >
            <Text style={styles.primaryButtonText}>Start Check</Text>
          </Pressable>
        </View>
      </View>

      <View style={[styles.sectionCard, contactReady ? styles.readyCard : styles.warningCard]}>
        <Text style={styles.sectionTitle}>Emergency contact</Text>

        <Text style={styles.stepText}>
          {contactReady
            ? `Ready. Alerts will be prepared for ${contactName || 'your saved contact'}.`
            : 'Not set up yet. Add an emergency contact in Profile before using the impairment alert feature.'}
        </Text>

        <Pressable
          style={contactReady ? styles.actionButtonMid : styles.actionButtonWarn}
          onPress={() => router.push('/profile')}
        >
          <Text style={styles.actionButtonText}>
            {contactReady ? 'Edit Emergency Contact' : 'Set Up Emergency Contact'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>How it works</Text>

        <View style={styles.stepItem}>
          <Text style={styles.stepNumber}>1</Text>
          <View style={styles.stepTextWrap}>
            <Text style={styles.stepTitle}>Capture speech</Text>
            <Text style={styles.stepText}>
              Record a short voice sample or upload a WAV file for testing.
            </Text>
          </View>
        </View>

        <View style={styles.stepItem}>
          <Text style={styles.stepNumber}>2</Text>
          <View style={styles.stepTextWrap}>
            <Text style={styles.stepTitle}>Capture gait</Text>
            <Text style={styles.stepText}>
              Walk briefly with your phone while motion data is recorded.
            </Text>
          </View>
        </View>

        <View style={styles.stepItem}>
          <Text style={styles.stepNumber}>3</Text>
          <View style={styles.stepTextWrap}>
            <Text style={styles.stepTitle}>Get a weighted result</Text>
            <Text style={styles.stepText}>
              Speech and gait probabilities are combined into one final estimate.
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Quick actions</Text>

        <Pressable style={styles.actionButtonDark} onPress={() => router.push('/speech')}>
          <Text style={styles.actionButtonText}>Open Speech Test</Text>
        </Pressable>

        <Pressable style={styles.actionButtonMid} onPress={() => router.push('/gait')}>
          <Text style={styles.actionButtonText}>Open Gait Test</Text>
        </Pressable>

        <Pressable style={styles.actionButtonMid} onPress={() => router.push('/test')}>
          <Text style={styles.actionButtonText}>Open Combined Result</Text>
        </Pressable>

        <Pressable style={styles.actionButtonLight} onPress={() => router.push('/profile')}>
          <Text style={styles.actionButtonTextDark}>Open Profile</Text>
        </Pressable>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Safety reminder</Text>
        <Text style={styles.stepText}>
          When geofencing is enabled, SoberSense can send a reminder when you enter a selected area.
        </Text>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>About & Safety</Text>

        <Text style={styles.stepText}>
          SoberSense is a research prototype that estimates alcohol impairment using speech and gait analysis.
        </Text>

        <Text style={styles.stepText}>
          Speech and walking data are analysed using machine learning models, and the results are combined into a single impairment estimate.
        </Text>

        <Text style={styles.stepText}>
          If the result indicates likely impairment, the app shows a safety warning and allows the user to send an alert message with their location to a trusted contact.
        </Text>

        <Text style={styles.stepText}>
          This system is advisory only and should not be used as a legal or medical test.
        </Text>
      </View>

      <View style={styles.footerCard}>
        <Text style={styles.footerText}>
          SoberSense is a research prototype and should be treated as advisory only.
        </Text>
      </View>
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
  heroCard: {
    backgroundColor: '#111827',
    borderRadius: 22,
    padding: 24,
    marginBottom: 18,
  },
  eyebrow: {
    color: '#CBD5E1',
    fontSize: 13,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '700',
    marginBottom: 10,
  },
  subtitle: {
    color: '#E5E7EB',
    fontSize: 15,
    lineHeight: 23,
    marginBottom: 22,
  },
  heroActions: {
    gap: 10,
  },
  primaryButton: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    borderRadius: 12,
  },
  primaryButtonText: {
    color: '#111827',
    textAlign: 'center',
    fontWeight: '700',
    fontSize: 16,
  },
  secondaryButton: {
    backgroundColor: '#1F2937',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#374151',
  },
  secondaryButtonText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 16,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  warningCard: {
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
  },
  readyCard: {
    borderColor: '#86EFAC',
    backgroundColor: '#F0FDF4',
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 14,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#111827',
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 28,
    fontWeight: '700',
    marginRight: 12,
    overflow: 'hidden',
  },
  stepTextWrap: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  stepText: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 21,
    marginBottom: 10,
  },
  actionButtonDark: {
    backgroundColor: '#111827',
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 10,
  },
  actionButtonMid: {
    backgroundColor: '#374151',
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 12,
  },
  actionButtonWarn: {
    backgroundColor: '#DC2626',
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 12,
  },
  actionButtonLight: {
    backgroundColor: '#F3F4F6',
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  actionButtonText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 15,
  },
  actionButtonTextDark: {
    color: '#111827',
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 15,
  },
  footerCard: {
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  footerText: {
    textAlign: 'center',
    fontSize: 13,
    color: '#4B5563',
    lineHeight: 20,
  },
});
