import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

const DEFAULT_HELPER_URL = 'http://192.168.0.74:8787';
const WEB_API_URL =
  process.env.NODE_ENV === 'production'
    ? '/api'
    : process.env.EXPO_PUBLIC_WEB_API_URL || '/api';
const HELPER_URL =
  Platform.OS === 'web' ? WEB_API_URL : process.env.EXPO_PUBLIC_HELPER_URL || DEFAULT_HELPER_URL;
const BODY_NUMBERS_KEY = '@health-helper/body-numbers-v1';
const BODY_LOG_KEY = '@health-helper/body-log-v1';
const SLEEP_LOG_KEY = '@health-helper/sleep-log-v1';

const COLORS = {
  navy: '#102A43',
  navySoft: '#234B6E',
  blue: '#1479D1',
  blueDark: '#0B5AA3',
  sky: '#EAF5FF',
  mint: '#E1F7F0',
  mintText: '#08705A',
  amber: '#FFF2D6',
  amberText: '#8A5200',
  red: '#FFF0F0',
  redText: '#9A3030',
  ink: '#142E46',
  muted: '#61778C',
  line: '#D9E6F0',
  paper: '#FFFFFF',
  background: '#F5F9FC',
};

const FRIENDLY_ERROR =
  'I could not get an answer right now. Please check the Wi-Fi and make sure the helper is running on the computer.';

function getUserErrorMessage(error) {
  return error?.userFacing && error.message ? error.message : FRIENDLY_ERROR;
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function formatDay(dateKey) {
  const date = new Date(`${dateKey}T12:00:00`);
  if (Number.isNaN(date.getTime())) return dateKey;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function useStoredList(key) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(key)
      .then((raw) => {
        if (!active || !raw) return;
        const saved = JSON.parse(raw);
        setItems(Array.isArray(saved) ? saved : []);
      })
      .catch(() => {
        // The app can still be used if local storage is unavailable.
      });

    return () => {
      active = false;
    };
  }, [key]);

  return [items, setItems];
}

function getRangeGuide(kind, rawValue) {
  if (rawValue === '' || rawValue === null || rawValue === undefined) return null;
  const value = Number(rawValue);
  if (!Number.isFinite(value)) return { label: 'Check this number', tone: 'warning' };

  if (kind === 'temperature') {
    if (value >= 100.4) {
      return { label: 'At or above a common fever threshold', tone: 'warning' };
    }
    if (value >= 95 && value < 100.4) {
      return { label: 'Below a common fever threshold', tone: 'good' };
    }
    return { label: 'Check how this was measured', tone: 'warning' };
  }

  if (value >= 60 && value <= 120) {
    return { label: 'Broad guide only — age and activity matter', tone: 'good' };
  }
  return { label: 'Ask an adult if measured at rest', tone: 'warning' };
}

function useStoredBodyNumbers() {
  const [bodyNumbers, setBodyNumbers] = useState({ temperatureF: '', heartRateBpm: '' });

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(BODY_NUMBERS_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        const saved = JSON.parse(raw);
        setBodyNumbers({
          temperatureF: saved.temperatureF || '',
          heartRateBpm: saved.heartRateBpm || '',
        });
      })
      .catch(() => {
        // The app can still be used if local storage is unavailable.
      });

    return () => {
      active = false;
    };
  }, []);

  return [bodyNumbers, setBodyNumbers];
}

function SectionLabel({ number, eyebrow, title, detail }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.numberBadge}>
        <Text style={styles.numberBadgeText}>{number}</Text>
      </View>
      <View style={styles.sectionHeaderCopy}>
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <Text style={styles.sectionTitle}>{title}</Text>
        {detail ? <Text style={styles.sectionDetail}>{detail}</Text> : null}
      </View>
    </View>
  );
}

function PrimaryButton({ label, loading, onPress, disabled }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled || loading) }}
      onPress={onPress}
      disabled={Boolean(disabled || loading)}
      style={({ pressed }) => [
        styles.primaryButton,
        pressed ? styles.buttonPressed : null,
        disabled || loading ? styles.disabledButton : null,
      ]}
    >
      {loading ? <ActivityIndicator color={COLORS.paper} size="small" /> : null}
      <Text style={styles.primaryButtonText}>{loading ? 'Thinking…' : label}</Text>
      {!loading ? <Text style={styles.buttonArrow}>→</Text> : null}
    </Pressable>
  );
}

function ResultCard({ result, title }) {
  if (!result) return null;

  return (
    <View style={styles.resultCard} accessibilityLiveRegion="polite">
      <View style={styles.resultHeader}>
        <View style={styles.resultDot} />
        <Text style={styles.resultEyebrow}>{title || 'AI CHECK'}</Text>
      </View>
      <Text style={styles.resultGuess}>{result.sickGuess || 'The AI is not sure yet.'}</Text>
      <Text style={styles.resultAnswer}>
        {result.answer || 'Please ask a doctor for help deciding what to do next.'}
      </Text>

      {result.callDoctor ? (
        <View style={styles.doctorNotice}>
          <Text style={styles.doctorNoticeTitle}>Talk with a doctor or trusted adult</Text>
          <Text style={styles.doctorNoticeText}>
            {result.doctorReason ||
              'The AI is unsure, so a real healthcare professional should check this.'}
          </Text>
        </View>
      ) : null}

      <Text style={styles.resultDisclaimer}>
        This is a careful first guess, not a diagnosis. If you feel worse or are worried, get real medical help.
      </Text>
    </View>
  );
}

function Toggle({ value, onChange }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={styles.toggleRow}
    >
      <View style={[styles.toggle, value ? styles.toggleOn : null]}>
        <View style={[styles.toggleKnob, value ? styles.toggleKnobOn : null]} />
      </View>
      <Text style={styles.toggleLabel}>Let the AI use these numbers for this answer</Text>
    </Pressable>
  );
}

function GuideBadge({ guide }) {
  if (!guide) return null;
  return (
    <Text style={[styles.guideBadge, guide.tone === 'warning' ? styles.guideWarning : styles.guideGood]}>
      {guide.label}
    </Text>
  );
}

function TrendChart({ logs }) {
  const recent = [...logs].sort((a, b) => a.dateKey.localeCompare(b.dateKey)).slice(-7);
  if (recent.length === 0) {
    return <Text style={styles.emptyText}>Save body numbers today to start your 7-day trend.</Text>;
  }

  const temperatureValues = recent
    .map((entry) => Number(entry.temperatureF))
    .filter((value) => Number.isFinite(value));
  const heartRateValues = recent
    .map((entry) => Number(entry.heartRateBpm))
    .filter((value) => Number.isFinite(value));
  const temperatureMin = Math.min(95, ...temperatureValues);
  const temperatureMax = Math.max(102, ...temperatureValues);
  const heartRateMin = Math.min(40, ...heartRateValues);
  const heartRateMax = Math.max(150, ...heartRateValues);
  const barHeight = (rawValue, min, max) => {
    const value = Number(rawValue);
    if (!Number.isFinite(value) || min === max) return 0;
    return Math.max(4, Math.min(76, ((value - min) / (max - min)) * 76));
  };

  const renderBars = (field, min, max, barStyle) => (
    <View style={styles.chartRow}>
      {recent.map((entry) => (
        <View style={styles.chartColumn} key={`${field}-${entry.id}`}>
          <View style={styles.chartTrack}>
            <View
              style={[
                styles.chartBar,
                barStyle,
                { height: barHeight(entry[field], min, max) },
              ]}
            />
          </View>
          <Text style={styles.chartValue}>{entry[field] || '—'}</Text>
        </View>
      ))}
    </View>
  );

  return (
    <View style={styles.chartBox}>
      <Text style={styles.chartLabel}>Temperature (°F)</Text>
      {renderBars('temperatureF', temperatureMin, temperatureMax, styles.temperatureBar)}
      <Text style={styles.chartLabel}>Heart rate (bpm)</Text>
      {renderBars('heartRateBpm', heartRateMin, heartRateMax, styles.heartBar)}
      <View style={styles.chartDates}>
        {recent.map((entry) => (
          <Text style={styles.chartDate} key={`date-${entry.id}`}>
            {formatDay(entry.dateKey)}
          </Text>
        ))}
      </View>
    </View>
  );
}

function SleepLogList({ logs }) {
  if (logs.length === 0) {
    return <Text style={styles.emptyText}>No sleep entries yet.</Text>;
  }

  return (
    <View style={styles.sleepList}>
      {logs
        .slice()
        .reverse()
        .slice(0, 7)
        .map((entry) => (
          <View style={styles.sleepRow} key={entry.id}>
            <Text style={styles.sleepDate}>{formatDay(entry.dateKey)}</Text>
            <Text style={styles.sleepValue}>{entry.hours} hours</Text>
          </View>
        ))}
    </View>
  );
}

export default function App() {
  const [symptoms, setSymptoms] = useState('');
  const [question, setQuestion] = useState('');
  const [bodyNumbers, setBodyNumbers] = useStoredBodyNumbers();
  const [bodyLogs, setBodyLogs] = useStoredList(BODY_LOG_KEY);
  const [sleepLogs, setSleepLogs] = useStoredList(SLEEP_LOG_KEY);
  const [shareBodyNumbers, setShareBodyNumbers] = useState(false);
  const [symptomResult, setSymptomResult] = useState(null);
  const [questionResult, setQuestionResult] = useState(null);
  const [symptomError, setSymptomError] = useState('');
  const [questionError, setQuestionError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [sleepHours, setSleepHours] = useState('');
  const [logMessage, setLogMessage] = useState('');
  const [loadingMode, setLoadingMode] = useState('');

  const temperatureGuide = getRangeGuide('temperature', bodyNumbers.temperatureF);
  const heartRateGuide = getRangeGuide('heartRate', bodyNumbers.heartRateBpm);

  const updateBodyNumber = (key, value) => {
    setBodyNumbers((current) => ({ ...current, [key]: value }));
  };

  const requestAnswer = async (kind, message) => {
    let response;
    try {
      response = await fetch(`${HELPER_URL}/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind,
          message,
          includeBodyNumbers: shareBodyNumbers,
          bodyNumbers: shareBodyNumbers ? bodyNumbers : undefined,
        }),
      });
    } catch {
      const error = new Error(FRIENDLY_ERROR);
      error.userFacing = true;
      throw error;
    }

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      const error = new Error(payload?.error?.message || payload?.message || FRIENDLY_ERROR);
      error.userFacing = true;
      throw error;
    }
    return payload;
  };

  const checkSymptoms = async () => {
    const trimmed = symptoms.trim();
    if (!trimmed) {
      setSymptomError('Type a symptom first, like “my throat hurts.”');
      return;
    }

    setLoadingMode('symptoms');
    setSymptomError('');
    try {
      setSymptomResult(await requestAnswer('symptoms', trimmed));
    } catch (error) {
      setSymptomError(getUserErrorMessage(error));
    } finally {
      setLoadingMode('');
    }
  };

  const askQuestion = async () => {
    const trimmed = question.trim();
    if (!trimmed) {
      setQuestionError('Type a health question first.');
      return;
    }

    setLoadingMode('question');
    setQuestionError('');
    try {
      setQuestionResult(await requestAnswer('question', trimmed));
    } catch (error) {
      setQuestionError(getUserErrorMessage(error));
    } finally {
      setLoadingMode('');
    }
  };

  const saveBodyNumbers = async () => {
    if (!bodyNumbers.temperatureF.trim() && !bodyNumbers.heartRateBpm.trim()) {
      setSaveMessage('Enter a temperature or heart rate first.');
      return;
    }

    const entry = {
      id: `${Date.now()}`,
      dateKey: todayKey(),
      temperatureF: bodyNumbers.temperatureF.trim(),
      heartRateBpm: bodyNumbers.heartRateBpm.trim(),
    };
    const nextLogs = [...bodyLogs.filter((item) => item.dateKey !== entry.dateKey), entry]
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
      .slice(-60);

    try {
      await Promise.all([
        AsyncStorage.setItem(BODY_NUMBERS_KEY, JSON.stringify(bodyNumbers)),
        AsyncStorage.setItem(BODY_LOG_KEY, JSON.stringify(nextLogs)),
      ]);
      setBodyLogs(nextLogs);
      setSaveMessage('Saved on this phone. These numbers stay here unless you turn on sharing.');
    } catch {
      setSaveMessage('I could not save that on the phone. Please try again.');
    }
  };

  const saveSleep = async () => {
    const hours = Number(sleepHours);
    if (!Number.isFinite(hours) || hours < 0 || hours > 24) {
      setLogMessage('Enter sleep from 0 to 24 hours.');
      return;
    }

    const entry = {
      id: `${Date.now()}`,
      dateKey: todayKey(),
      hours: Number(hours.toFixed(1)),
    };
    const nextLogs = [...sleepLogs.filter((item) => item.dateKey !== entry.dateKey), entry]
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
      .slice(-60);

    try {
      await AsyncStorage.setItem(SLEEP_LOG_KEY, JSON.stringify(nextLogs));
      setSleepLogs(nextLogs);
      setSleepHours('');
      setLogMessage('Sleep saved on this phone.');
    } catch {
      setLogMessage('I could not save sleep right now. Please try again.');
    }
  };

  const chooseSymptom = (value) => {
    setSymptoms(value);
    setSymptomError('');
  };

  return (
    <View style={Platform.OS === 'web' ? styles.webStage : styles.nativeStage}>
      <KeyboardAvoidingView
        style={[styles.flex, Platform.OS === 'web' ? styles.webPhoneFrame : null]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <StatusBar style="light" />
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <View style={styles.heroTopRow}>
            <View style={styles.brandMark}>
              <Text style={styles.brandMarkText}>+</Text>
            </View>
            <Text style={styles.brandName}>HEALTH HELPER</Text>
            <View style={styles.versionPill}>
              <Text style={styles.versionPillText}>VERSION 1</Text>
            </View>
          </View>
          <Text style={styles.heroTitle}>Know what to do next.</Text>
          <Text style={styles.heroSubtitle}>
            A calm first step when you feel sick — with an AI guess and a clear safety plan.
          </Text>
          <View style={styles.heroFeatures}>
            <Text style={styles.heroFeature}>01  Symptoms</Text>
            <Text style={styles.heroFeature}>02  Body numbers</Text>
            <Text style={styles.heroFeature}>03  Safe answers</Text>
          </View>
        </View>

        <View style={styles.safetyBanner}>
          <View style={styles.safetyIcon}>
            <Text style={styles.safetyIconText}>!</Text>
          </View>
          <View style={styles.safetyCopy}>
            <Text style={styles.safetyTitle}>A helper, not a doctor</Text>
            <Text style={styles.safetyText}>
              Health Helper can be wrong. When the AI is unsure, it will tell you to get help from a doctor or trusted adult.
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <SectionLabel
            number="01"
            eyebrow="MAIN CHECK"
            title="How are you feeling?"
            detail="Start with the symptoms you notice. A short description is enough."
          />
          <TextInput
            accessibilityLabel="Describe your symptoms"
            style={[styles.input, styles.symptomInput]}
            value={symptoms}
            onChangeText={setSymptoms}
            placeholder="Example: My throat hurts and I feel tired"
            placeholderTextColor={COLORS.muted}
            multiline
            textAlignVertical="top"
            returnKeyType="done"
            onSubmitEditing={checkSymptoms}
          />
          <View style={styles.quickRow}>
            <Text style={styles.quickLabel}>Try one:</Text>
            {['My throat hurts', 'I feel dizzy', 'I have a fever'].map((item) => (
              <Pressable key={item} onPress={() => chooseSymptom(item)} style={styles.quickChip}>
                <Text style={styles.quickChipText}>{item}</Text>
              </Pressable>
            ))}
          </View>
          <PrimaryButton
            label="Get a safe first guess"
            loading={loadingMode === 'symptoms'}
            disabled={Boolean(loadingMode && loadingMode !== 'symptoms')}
            onPress={checkSymptoms}
          />
          {symptomError ? <Text style={styles.errorText}>{symptomError}</Text> : null}
          <ResultCard result={symptomResult} title="YOUR FIRST GUESS" />
        </View>

        <View style={styles.card}>
          <SectionLabel
            number="02"
            eyebrow="OPTIONAL CONTEXT"
            title="Add body numbers"
            detail="Save them on this phone. They are shared with the AI only when you choose."
          />
          <View style={styles.numberFieldsRow}>
            <View style={styles.numberField}>
              <Text style={styles.fieldLabel}>Temperature</Text>
              <View style={styles.fieldWithUnit}>
                <TextInput
                  accessibilityLabel="Temperature in degrees Fahrenheit"
                  style={styles.numberInput}
                  value={bodyNumbers.temperatureF}
                  onChangeText={(value) => updateBodyNumber('temperatureF', value)}
                  placeholder="98.6"
                  placeholderTextColor={COLORS.muted}
                  keyboardType="decimal-pad"
                />
                <Text style={styles.unitText}>°F</Text>
              </View>
              <GuideBadge guide={temperatureGuide} />
            </View>
            <View style={styles.numberField}>
              <Text style={styles.fieldLabel}>Heart rate</Text>
              <View style={styles.fieldWithUnit}>
                <TextInput
                  accessibilityLabel="Heart rate in beats per minute"
                  style={styles.numberInput}
                  value={bodyNumbers.heartRateBpm}
                  onChangeText={(value) => updateBodyNumber('heartRateBpm', value)}
                  placeholder="80"
                  placeholderTextColor={COLORS.muted}
                  keyboardType="number-pad"
                />
                <Text style={styles.unitText}>bpm</Text>
              </View>
              <GuideBadge guide={heartRateGuide} />
            </View>
          </View>
          <Text style={styles.smallNote}>
            General guides only: age, activity, stress, and how you measured them can change these numbers.
          </Text>
          <Pressable onPress={saveBodyNumbers} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>Save on this phone</Text>
            <Text style={styles.secondaryButtonArrow}>→</Text>
          </Pressable>
          <Toggle value={shareBodyNumbers} onChange={setShareBodyNumbers} />
          {saveMessage ? <Text style={styles.successText}>{saveMessage}</Text> : null}
        </View>

        <View style={styles.card}>
          <SectionLabel
            number="03"
            eyebrow="SEE A PATTERN"
            title="Your 7-day trend"
            detail="Save body numbers once a day to see a simple local chart."
          />
          <TrendChart logs={bodyLogs} />
          <Text style={styles.smallNote}>
            A trend can show patterns, but it cannot tell you whether you are sick.
          </Text>
        </View>

        <View style={styles.card}>
          <SectionLabel
            number="04"
            eyebrow="DAILY CHECK-IN"
            title="Log your sleep"
            detail="Keep a simple record of how many hours you slept last night."
          />
          <View style={styles.sleepEntryRow}>
            <TextInput
              accessibilityLabel="Hours of sleep"
              style={[styles.input, styles.sleepInput]}
              value={sleepHours}
              onChangeText={setSleepHours}
              placeholder="8"
              placeholderTextColor={COLORS.muted}
              keyboardType="decimal-pad"
            />
            <Text style={styles.sleepUnit}>hours</Text>
            <Pressable onPress={saveSleep} style={styles.sleepButton}>
              <Text style={styles.sleepButtonText}>Save</Text>
            </Pressable>
          </View>
          <SleepLogList logs={sleepLogs} />
          {logMessage ? <Text style={styles.successText}>{logMessage}</Text> : null}
        </View>

        <View style={styles.card}>
          <SectionLabel
            number="05"
            eyebrow="ASK ANYTHING REAL"
            title="Have a health question?"
            detail="Ask the AI a clear question and get a careful answer."
          />
          <TextInput
            accessibilityLabel="Ask a health question"
            style={[styles.input, styles.questionInput]}
            value={question}
            onChangeText={setQuestion}
            placeholder="Example: What can help a sore throat?"
            placeholderTextColor={COLORS.muted}
            multiline
            textAlignVertical="top"
            returnKeyType="done"
            onSubmitEditing={askQuestion}
          />
          <PrimaryButton
            label="Ask the AI"
            loading={loadingMode === 'question'}
            disabled={Boolean(loadingMode && loadingMode !== 'question')}
            onPress={askQuestion}
          />
          {questionError ? <Text style={styles.errorText}>{questionError}</Text> : null}
          <ResultCard result={questionResult} title="SAFE ANSWER" />
        </View>

        <View style={styles.footerSafety}>
          <Text style={styles.footerSafetyTitle}>Need urgent help?</Text>
          <Text style={styles.footerSafetyText}>
            Tell a trusted adult and call local emergency services for trouble breathing, blue lips, chest pain with fainting, a seizure, or if someone is hard to wake up.
          </Text>
        </View>
        <Text style={styles.footerText}>
          Made for the Presidential SI Challenge · Student project · Your saved health logs stay on this phone.
        </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.background },
  nativeStage: { flex: 1 },
  webStage: {
    flex: 1,
    minHeight: '100vh',
    backgroundColor: '#E7EDF2',
    alignItems: 'center',
  },
  webPhoneFrame: {
    width: '100%',
    maxWidth: 400,
    height: '100vh',
    backgroundColor: COLORS.background,
    overflow: 'hidden',
    boxShadow: '0 10px 34px rgba(16, 42, 67, 0.16)',
  },
  container: { padding: 16, paddingBottom: 42 },
  hero: {
    backgroundColor: COLORS.navy,
    borderRadius: 28,
    padding: 20,
    paddingTop: 22,
    marginBottom: 12,
    overflow: 'hidden',
  },
  heroTopRow: { flexDirection: 'row', alignItems: 'center' },
  brandMark: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: '#76E1C1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },
  brandMarkText: { color: COLORS.navy, fontSize: 22, lineHeight: 23, fontWeight: '800' },
  brandName: { color: '#B5D4EA', fontSize: 12, letterSpacing: 1.4, fontWeight: '800' },
  versionPill: { marginLeft: 'auto', borderColor: '#456985', borderWidth: 1, borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5 },
  versionPillText: { color: '#B5D4EA', fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  heroTitle: { color: COLORS.paper, fontSize: 31, lineHeight: 36, fontWeight: '800', marginTop: 24 },
  heroSubtitle: { color: '#C6DCEC', fontSize: 15, lineHeight: 22, marginTop: 9, maxWidth: 330 },
  heroFeatures: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 20 },
  heroFeature: { color: '#BFE8DC', backgroundColor: '#1B4563', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 7, fontSize: 11, fontWeight: '700' },
  safetyBanner: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: COLORS.amber, borderColor: '#F3D59B', borderWidth: 1, borderRadius: 18, padding: 13, marginBottom: 12 },
  safetyIcon: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#F6C968', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  safetyIconText: { color: COLORS.amberText, fontSize: 17, fontWeight: '900' },
  safetyCopy: { flex: 1 },
  safetyTitle: { color: COLORS.amberText, fontSize: 14, fontWeight: '800' },
  safetyText: { color: '#77500C', fontSize: 12, lineHeight: 18, marginTop: 3 },
  card: { backgroundColor: COLORS.paper, borderColor: COLORS.line, borderWidth: 1, borderRadius: 22, padding: 17, marginBottom: 12, shadowColor: '#0D3552', shadowOpacity: 0.04, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14 },
  numberBadge: { width: 38, height: 38, borderRadius: 13, backgroundColor: COLORS.mint, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  numberBadgeText: { color: COLORS.mintText, fontSize: 12, fontWeight: '900' },
  sectionHeaderCopy: { flex: 1 },
  eyebrow: { color: COLORS.blueDark, fontSize: 10, fontWeight: '900', letterSpacing: 1.2 },
  sectionTitle: { color: COLORS.ink, fontSize: 21, lineHeight: 26, fontWeight: '800', marginTop: 3 },
  sectionDetail: { color: COLORS.muted, fontSize: 13, lineHeight: 19, marginTop: 3 },
  input: { borderColor: COLORS.line, borderWidth: 1, borderRadius: 14, paddingHorizontal: 13, paddingVertical: 12, color: COLORS.ink, fontSize: 15, backgroundColor: '#FBFDFF' },
  symptomInput: { minHeight: 95, marginBottom: 9 },
  questionInput: { minHeight: 82, marginBottom: 10 },
  quickRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  quickLabel: { color: COLORS.muted, fontSize: 11, fontWeight: '700' },
  quickChip: { borderColor: COLORS.line, borderWidth: 1, borderRadius: 16, paddingHorizontal: 8, paddingVertical: 5 },
  quickChipText: { color: COLORS.navySoft, fontSize: 11, fontWeight: '700' },
  primaryButton: { minHeight: 51, borderRadius: 14, backgroundColor: COLORS.blue, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 15 },
  primaryButtonText: { color: COLORS.paper, fontSize: 15, fontWeight: '800' },
  buttonArrow: { color: COLORS.paper, fontSize: 20, fontWeight: '500', marginLeft: 10, marginTop: -2 },
  buttonPressed: { opacity: 0.85 },
  disabledButton: { opacity: 0.55 },
  errorText: { color: COLORS.redText, fontSize: 13, lineHeight: 19, marginTop: 9 },
  resultCard: { backgroundColor: COLORS.sky, borderRadius: 16, padding: 14, marginTop: 14 },
  resultHeader: { flexDirection: 'row', alignItems: 'center' },
  resultDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.blue, marginRight: 7 },
  resultEyebrow: { color: COLORS.blueDark, fontSize: 10, fontWeight: '900', letterSpacing: 1.1 },
  resultGuess: { color: COLORS.ink, fontSize: 19, lineHeight: 24, fontWeight: '800', marginTop: 7 },
  resultAnswer: { color: COLORS.ink, fontSize: 14, lineHeight: 21, marginTop: 7 },
  doctorNotice: { backgroundColor: COLORS.amber, borderRadius: 12, padding: 11, marginTop: 12 },
  doctorNoticeTitle: { color: COLORS.amberText, fontSize: 14, fontWeight: '800' },
  doctorNoticeText: { color: '#77500C', fontSize: 13, lineHeight: 18, marginTop: 3 },
  resultDisclaimer: { color: COLORS.muted, fontSize: 11, lineHeight: 16, marginTop: 12 },
  numberFieldsRow: { flexDirection: 'row', gap: 10 },
  numberField: { flex: 1 },
  fieldLabel: { color: COLORS.ink, fontSize: 12, fontWeight: '800', marginBottom: 6 },
  fieldWithUnit: { flexDirection: 'row', alignItems: 'center', borderColor: COLORS.line, borderWidth: 1, borderRadius: 14, backgroundColor: '#FBFDFF', paddingRight: 10 },
  numberInput: { flex: 1, minHeight: 48, paddingHorizontal: 12, color: COLORS.ink, fontSize: 15 },
  unitText: { color: COLORS.muted, fontSize: 12, fontWeight: '700' },
  smallNote: { color: COLORS.muted, fontSize: 11, lineHeight: 17, marginTop: 9 },
  guideBadge: { alignSelf: 'flex-start', borderRadius: 10, paddingHorizontal: 7, paddingVertical: 4, marginTop: 6, fontSize: 10, lineHeight: 14, fontWeight: '800' },
  guideGood: { color: COLORS.mintText, backgroundColor: COLORS.mint },
  guideWarning: { color: COLORS.amberText, backgroundColor: COLORS.amber },
  chartBox: { backgroundColor: '#F8FBFD', borderColor: COLORS.line, borderWidth: 1, borderRadius: 15, padding: 11 },
  chartLabel: { color: COLORS.navySoft, fontSize: 11, fontWeight: '800', marginBottom: 7 },
  chartRow: { height: 91, flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 11 },
  chartColumn: { flex: 1, height: 91, alignItems: 'center', justifyContent: 'flex-end' },
  chartTrack: { width: '100%', height: 76, borderRadius: 7, backgroundColor: '#E6EEF4', justifyContent: 'flex-end', overflow: 'hidden' },
  chartBar: { width: '100%', borderRadius: 7, minHeight: 0 },
  temperatureBar: { backgroundColor: '#57B8E8' },
  heartBar: { backgroundColor: '#6ED0AC' },
  chartValue: { color: COLORS.muted, fontSize: 9, marginTop: 4 },
  chartDates: { flexDirection: 'row', gap: 8, borderTopColor: COLORS.line, borderTopWidth: 1, paddingTop: 8 },
  chartDate: { flex: 1, color: COLORS.muted, fontSize: 9, textAlign: 'center' },
  emptyText: { color: COLORS.muted, fontSize: 13, lineHeight: 19 },
  sleepEntryRow: { flexDirection: 'row', alignItems: 'center' },
  sleepInput: { flex: 1, minHeight: 46 },
  sleepUnit: { color: COLORS.muted, fontSize: 12, fontWeight: '700', marginHorizontal: 8 },
  sleepButton: { minHeight: 45, borderRadius: 12, backgroundColor: COLORS.blue, justifyContent: 'center', paddingHorizontal: 15 },
  sleepButtonText: { color: COLORS.paper, fontSize: 13, fontWeight: '800' },
  sleepList: { borderTopColor: COLORS.line, borderTopWidth: 1, marginTop: 13, paddingTop: 2 },
  sleepRow: { flexDirection: 'row', justifyContent: 'space-between', borderBottomColor: '#EEF3F7', borderBottomWidth: 1, paddingVertical: 9 },
  sleepDate: { color: COLORS.muted, fontSize: 12 },
  sleepValue: { color: COLORS.ink, fontSize: 12, fontWeight: '800' },
  secondaryButton: { minHeight: 45, borderColor: COLORS.blue, borderWidth: 1, borderRadius: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 11 },
  secondaryButtonText: { color: COLORS.blueDark, fontSize: 14, fontWeight: '800' },
  secondaryButtonArrow: { color: COLORS.blueDark, fontSize: 18, marginLeft: 8, marginTop: -1 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', marginTop: 15 },
  toggle: { width: 42, height: 24, borderRadius: 15, backgroundColor: '#B9C9D6', padding: 3, justifyContent: 'center' },
  toggleOn: { backgroundColor: COLORS.mintText },
  toggleKnob: { width: 18, height: 18, borderRadius: 9, backgroundColor: COLORS.paper },
  toggleKnobOn: { alignSelf: 'flex-end' },
  toggleLabel: { flex: 1, color: COLORS.ink, fontSize: 12, lineHeight: 17, marginLeft: 9 },
  successText: { color: COLORS.mintText, fontSize: 12, lineHeight: 18, marginTop: 9 },
  footerSafety: { backgroundColor: COLORS.red, borderColor: '#F1CACA', borderWidth: 1, borderRadius: 18, padding: 14, marginTop: 1 },
  footerSafetyTitle: { color: COLORS.redText, fontSize: 14, fontWeight: '800' },
  footerSafetyText: { color: '#7E3A3A', fontSize: 12, lineHeight: 18, marginTop: 4 },
  footerText: { color: COLORS.muted, fontSize: 11, lineHeight: 17, textAlign: 'center', marginTop: 17, paddingHorizontal: 12 },
});
