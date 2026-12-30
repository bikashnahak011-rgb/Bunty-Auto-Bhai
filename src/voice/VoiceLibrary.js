export const VOICE_CHARACTERS = [
  "bunty",
  "student",
  "aunty",
  "uncle",
  "inspector",
  "sleepy"
];

export const VOICE_LIBRARY = {
  bunty: { path: "/audio/voices/bunty", pitch: 1.08, rate: 1.02 },
  student: { path: "/audio/voices/student", pitch: 1.18, rate: 1.08 },
  aunty: { path: "/audio/voices/aunty", pitch: 1.12, rate: 0.96 },
  uncle: { path: "/audio/voices/uncle", pitch: 0.82, rate: 0.92 },
  inspector: { path: "/audio/voices/inspector", pitch: 0.92, rate: 0.88 },
  sleepy: { path: "/audio/voices/sleepy", pitch: 0.72, rate: 0.78 }
};

export function normalizeCharacter(character = "bunty") {
  const normalized = String(character).toLowerCase().trim();
  return VOICE_LIBRARY[normalized] ? normalized : "bunty";
}

export function getVoice(character) {
  return VOICE_LIBRARY[normalizeCharacter(character)];
}
