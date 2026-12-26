import AsyncStorage from '@react-native-async-storage/async-storage';

const PROFILE_KEY = 'adaptscore_student_profile_v1';

const DEFAULT_PROFILE = {
  userId: 'student_01',
  name: 'Banking Aspirant',
  language: 'English', // English | Hindi | Marathi
  unlockedTopicIds: [1, 8], // Topic 1 (Quant start) & Topic 8 (Reasoning start) unlocked by default
};

export async function loadStudentProfile() {
  try {
    const raw = await AsyncStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export async function saveStudentProfile(patch) {
  const current = await loadStudentProfile();
  const next = { ...current, ...patch };
  await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(next));
  return next;
}
