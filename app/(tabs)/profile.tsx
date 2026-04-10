import React, { useEffect, useState } from 'react';
import {
  ScrollView,
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import {
  getCurrentUser,
  saveEmergencyContactForUser,
  getEmergencyContactForUser,
  logoutUser,
} from '../../storage';

type SocialEvent = {
  id: string;
  title: string;
  dateTime: string;
  enabled: boolean;
};

export default function ProfileScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [socialEvents, setSocialEvents] = useState<SocialEvent[]>([]);
  const [eventTitle, setEventTitle] = useState('');
  const [eventDateTime, setEventDateTime] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [message, setMessage] = useState(
    'I may be impaired right now. Please check on me.'
  );

  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [postcode, setPostcode] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const user = await getCurrentUser();

      if (!user) return;

      setEmail(user.email || '');
      setName(user.name || '');

      const contact = await getEmergencyContactForUser(user.email);

      if (contact) {
        setContactName(contact.name || '');
        setContactPhone(contact.phone || '');
        setMessage(contact.message || 'I may be impaired right now. Please check on me.');

        const savedAddress = contact.homeAddress || '';
        const parts = savedAddress.split('\n');

        setAddressLine1(parts[0] || '');
        setAddressLine2(parts[1] || '');
        setCity(parts[2] || '');
        setPostcode(parts[3] || '');
      } else {
        setContactName('');
        setContactPhone('');
        setMessage('I may be impaired right now. Please check on me.');
        setAddressLine1('');
        setAddressLine2('');
        setCity('');
        setPostcode('');
      }
    } catch (error) {
      console.log('loadData error:', error);
      Alert.alert('Error', 'Could not load profile.');
    }
  }

  async function saveProfile() {
    try {
      const user = await getCurrentUser();

      if (!user) {
        Alert.alert('Error', 'No user found.');
        return;
      }

      if (!contactName.trim() || !contactPhone.trim()) {
        Alert.alert('Error', 'Enter emergency contact name and phone number.');
        return;
      }

      if (!addressLine1.trim() || !city.trim() || !postcode.trim()) {
        Alert.alert('Error', 'Enter address line 1, city, and postcode.');
        return;
      }

      const fullAddress = [
        addressLine1.trim(),
        addressLine2.trim(),
        city.trim(),
        postcode.trim(),
      ]
        .filter(Boolean)
        .join('\n');

      const contact = {
        name: contactName.trim(),
        phone: contactPhone.trim(),
        message: message.trim(),
        homeAddress: fullAddress,
      };

      await saveEmergencyContactForUser(user.email, contact);
      Alert.alert('Saved', 'Profile details saved.');
    } catch (error) {
      console.log('saveProfile error:', error);
      Alert.alert('Error', 'Could not save profile.');
    }
  }

  async function handleLogout() {
    try {
      await logoutUser();
      router.replace('/login');
    } catch (error) {
      console.log('logout error:', error);
      Alert.alert('Error', 'Could not log out.');
    }
  }

  function handleAddEvent() {
    if (!eventTitle.trim() || !eventDateTime.trim()) {
      Alert.alert('Error', 'Enter event name and date/time.');
      return;
    }

    const newEvent: SocialEvent = {
      id: Date.now().toString(),
      title: eventTitle.trim(),
      dateTime: eventDateTime.trim(),
      enabled: true,
    };

    setSocialEvents((prev) => [...prev, newEvent]);
    setEventTitle('');
    setEventDateTime('');
  }

  function handleDeleteEvent(id: string) {
    setSocialEvents((prev) => prev.filter((event) => event.id !== id));
  }

  const initials = name
    ? name
        .split(' ')
        .map((part: string) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'U';

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>

        <Text style={styles.name}>{name || 'User'}</Text>
        <Text style={styles.email}>{email}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>User Details</Text>

        <Text style={styles.label}>Name</Text>
        <TextInput
          placeholder="Your name"
          placeholderTextColor="#6B7280"
          value={name}
          editable={false}
          style={[styles.input, styles.inputDisabled]}
        />

        <Text style={styles.label}>Email</Text>
        <TextInput
          placeholder="Your email"
          placeholderTextColor="#6B7280"
          value={email}
          editable={false}
          style={[styles.input, styles.inputDisabled]}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Emergency Contact</Text>

        <Text style={styles.label}>Contact Name</Text>
        <TextInput
          placeholder="Contact name"
          placeholderTextColor="#6B7280"
          value={contactName}
          onChangeText={setContactName}
          style={styles.input}
          autoCapitalize="words"
        />

        <Text style={styles.label}>Phone Number</Text>
        <TextInput
          placeholder="Phone number (+44...)"
          placeholderTextColor="#6B7280"
          value={contactPhone}
          onChangeText={setContactPhone}
          style={styles.input}
          keyboardType="phone-pad"
        />

        <Text style={styles.label}>Emergency Message</Text>
        <TextInput
          placeholder="Emergency message"
          placeholderTextColor="#6B7280"
          value={message}
          onChangeText={setMessage}
          style={styles.messageInput}
          multiline
          textAlignVertical="top"
        />

        <Text style={styles.sectionTitleSmall}>Home Address</Text>

        <Text style={styles.label}>Address Line 1</Text>
        <TextInput
          placeholder="House / flat number and street"
          placeholderTextColor="#6B7280"
          value={addressLine1}
          onChangeText={setAddressLine1}
          style={styles.input}
          autoCapitalize="words"
        />

        <Text style={styles.label}>Address Line 2</Text>
        <TextInput
          placeholder="Apartment, building, area (optional)"
          placeholderTextColor="#6B7280"
          value={addressLine2}
          onChangeText={setAddressLine2}
          style={styles.input}
          autoCapitalize="words"
        />

        <Text style={styles.label}>City</Text>
        <TextInput
          placeholder="City"
          placeholderTextColor="#6B7280"
          value={city}
          onChangeText={setCity}
          style={styles.input}
          autoCapitalize="words"
        />

        <Text style={styles.label}>Postcode</Text>
        <TextInput
          placeholder="Postcode"
          placeholderTextColor="#6B7280"
          value={postcode}
          onChangeText={setPostcode}
          style={styles.input}
          autoCapitalize="characters"
        />

        <Text style={styles.sectionTitleSmall}>Social Calendar</Text>

        <Text style={styles.label}>Event Name</Text>
        <TextInput
          placeholder="Party, Dinner, Club..."
          placeholderTextColor="#6B7280"
          value={eventTitle}
          onChangeText={setEventTitle}
          style={styles.input}
        />

        <Text style={styles.label}>Date & Time</Text>
        <TextInput
          placeholder="2026-04-12 20:00"
          placeholderTextColor="#6B7280"
          value={eventDateTime}
          onChangeText={setEventDateTime}
          style={styles.input}
        />

        <Pressable style={styles.button} onPress={handleAddEvent}>
          <Text style={styles.buttonText}>Add Event</Text>
        </Pressable>

        {socialEvents.length === 0 ? (
          <Text style={styles.emptyText}>No social events added yet.</Text>
        ) : (
          socialEvents.map((event) => (
            <View key={event.id} style={styles.eventCard}>
              <Text style={styles.eventTitle}>{event.title}</Text>
              <Text style={styles.eventDate}>{event.dateTime}</Text>

              <Pressable
                style={styles.deleteButton}
                onPress={() => handleDeleteEvent(event.id)}
              >
                <Text style={styles.deleteButtonText}>Delete</Text>
              </Pressable>
            </View>
          ))
        )}

        <Pressable style={styles.button} onPress={saveProfile}>
          <Text style={styles.buttonText}>Save Profile</Text>
        </Pressable>

        <Pressable style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutButtonText}>Logout</Text>
        </Pressable>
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
  profileCard: {
    backgroundColor: '#111827',
    borderRadius: 22,
    padding: 24,
    marginBottom: 16,
    alignItems: 'center',
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#374151',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
  },
  name: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 4,
  },
  email: {
    color: '#E5E7EB',
    fontSize: 15,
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
  sectionTitleSmall: {
    fontSize: 17,
    fontWeight: '700',
    marginTop: 10,
    marginBottom: 8,
    color: '#111827',
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
    marginTop: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    marginBottom: 8,
    color: '#111827',
  },
  inputDisabled: {
    backgroundColor: '#F3F4F6',
    color: '#6B7280',
  },
  messageInput: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    marginBottom: 8,
    color: '#111827',
    minHeight: 110,
    textAlignVertical: 'top',
  },
  button: {
    backgroundColor: '#111827',
    paddingVertical: 14,
    borderRadius: 10,
    marginTop: 14,
  },
  buttonText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 15,
  },
  logoutButton: {
    backgroundColor: '#F3F4F6',
    paddingVertical: 14,
    borderRadius: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  logoutButtonText: {
    color: '#111827',
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 15,
  },
  emptyText: {
    marginTop: 12,
    color: '#6B7280',
    fontSize: 14,
  },
  eventCard: {
    marginTop: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    backgroundColor: '#FAFAFA',
  },
  eventTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  eventDate: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 4,
    marginBottom: 8,
  },
  deleteButton: {
    backgroundColor: '#DC2626',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  deleteButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
});
