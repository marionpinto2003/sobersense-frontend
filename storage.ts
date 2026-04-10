import AsyncStorage from '@react-native-async-storage/async-storage';

type UserRecord = {
  name: string;
  email: string;
  password: string;
};

type EmergencyContactRecord = {
  name: string;
  phone: string;
  message: string;
  homeAddress: string;
};

const CURRENT_USER_KEY = 'sobersense_current_user_email';
const USERS_KEY = 'sobersense_users_by_email';
const CONTACTS_KEY = 'sobersense_contacts_by_user';

const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

export function subscribeAuth(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

async function loadUsers(): Promise<Record<string, UserRecord>> {
  const raw = await AsyncStorage.getItem(USERS_KEY);
  if (!raw) return {};

  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

async function saveUsers(users: Record<string, UserRecord>) {
  await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));
}

async function loadContacts(): Promise<Record<string, EmergencyContactRecord>> {
  const raw = await AsyncStorage.getItem(CONTACTS_KEY);
  if (!raw) return {};

  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

async function saveContacts(contacts: Record<string, EmergencyContactRecord>) {
  await AsyncStorage.setItem(CONTACTS_KEY, JSON.stringify(contacts));
}

export async function saveCurrentUser(user: UserRecord) {
  const normalizedEmail = user.email.trim().toLowerCase();
  const users = await loadUsers();

  users[normalizedEmail] = {
    name: user.name.trim(),
    email: normalizedEmail,
    password: user.password,
  };

  await saveUsers(users);
  await AsyncStorage.setItem(CURRENT_USER_KEY, normalizedEmail);
  notify();
}

export async function getCurrentUser() {
  const currentUserEmail = await AsyncStorage.getItem(CURRENT_USER_KEY);
  if (!currentUserEmail) return null;

  const users = await loadUsers();
  return users[currentUserEmail] ?? null;
}

export async function getUserByEmail(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const users = await loadUsers();
  return users[normalizedEmail] ?? null;
}

export async function loginUser(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const users = await loadUsers();
  const user = users[normalizedEmail];

  if (!user) {
    return { ok: false, error: 'No account found for this email.' };
  }

  if (user.password !== password) {
    return { ok: false, error: 'Incorrect password.' };
  }

  await AsyncStorage.setItem(CURRENT_USER_KEY, normalizedEmail);
  notify();
  return { ok: true };
}

export async function saveEmergencyContactForUser(
  email: string,
  contact: EmergencyContactRecord
) {
  const normalizedEmail = email.trim().toLowerCase();
  const contacts = await loadContacts();
  contacts[normalizedEmail] = contact;
  await saveContacts(contacts);
}

export async function getEmergencyContactForUser(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const contacts = await loadContacts();
  return contacts[normalizedEmail] ?? null;
}

export async function logoutUser() {
  await AsyncStorage.removeItem(CURRENT_USER_KEY);
  notify();
}
