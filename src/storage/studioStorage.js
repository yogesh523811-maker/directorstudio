import { generateId, WRITING_FONTS } from '../utils/storyUtils.js';

const DB_NAME = 'my_director_studio_db';
const DB_VERSION = 1;
const STORIES_STORE = 'stories';
const SETTINGS_STORE = 'settings';

const LS_STORIES_KEY = 'mds_stories_v1';
const LS_SETTINGS_KEY = 'mds_settings_v1';
const LS_INITIALIZED_KEY = 'mds_initialized_v1';

export const DEFAULT_SETTINGS = {
  themeMode: 'light', // 'light' (Crisp White) | 'soft-paper' (Warm Studio Paper)
  writingFont: WRITING_FONTS[0].value,
  fontSize: 12, // in pt
  autoSaveEnabled: true,
  autoSaveIntervalMs: 1500,
  defaultTargetWords: 3000,
  showWordCountInSidebar: true
};

export function createStarterStory() {
  const now = new Date();
  const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString();
  const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString();

  const arjunId = generateId();
  const meeraId = generateId();
  const rajanId = generateId();

  return {
    id: generateId(),
    title: 'The Monsoon Letter',
    genre: 'Drama',
    language: 'English',
    storyType: 'Feature Film',
    directorName: 'Director Studio',
    description:
      'An estranged railway stationmaster discovers an undelivered letter from twenty years ago during a coastal storm, setting off a quiet journey of reconciliation.',
    targetWordCount: 1500,
    documentFont: WRITING_FONTS[0].value,
    documentFontSize: 12,
    documentHtml: `<h1>ACT I — THE QUIET PLATFORM</h1><p>A coastal town slows down beneath grey July clouds. <strong>ARJUN</strong> (54), a meticulous stationmaster nearing retirement, keeps the old brass clock ticking while the world outside shifts toward high-speed rails and forgotten promises.</p><p>When the monsoon breaks open the roof of the station archive room, a rusted tin box tumbles down from the rafters. Inside lies a sealed envelope addressed in familiar handwriting—never stamped, never mailed.</p><h2>Director's Visual Note</h2><ul><li>Keep camera framing still and observational in the opening ten minutes.</li><li>Use natural rain ambience as the primary score until the letter is opened.</li><li>Contrast the warm amber lantern inside the office against cool slate-blue rain outside.</li></ul>`,
    characters: [
      {
        id: arjunId,
        name: 'Arjun',
        age: '54',
        role: 'Protagonist',
        personality: 'Reserved, observant, deeply principled, carries quiet regret beneath disciplined daily habits.',
        appearance: 'Silver-streaked hair, neatly pressed khaki railway shirt, round wire spectacles, steady posture.',
        background: 'Has served at the small coastal station for 28 years after choosing duty over a chance to move to the city.',
        relationships: 'Former close friend and estranged brother-in-law to Rajan; mentor figure to young clerk Meera.'
      },
      {
        id: meeraId,
        name: 'Meera',
        age: '26',
        role: 'Supporting',
        personality: 'Curious, empathetic, energetic, unafraid to challenge old silences.',
        appearance: 'Practical cotton kurta, satchel slung across shoulder, bright attentive eyes, rain-damp hair.',
        background: 'Recently transferred from the central city office; sees beauty in the decaying heritage station.',
        relationships: 'Works directly under Arjun; urges him to trace the recipient of the undelivered letter.'
      },
      {
        id: rajanId,
        name: 'Rajan',
        age: '57',
        role: 'Supporting',
        personality: 'Guarded, proud, eloquent, haunted by an unspoken misunderstanding from two decades ago.',
        appearance: 'Linen coat, weathered hands, calm voice, carries a pocket notebook.',
        background: 'Left the coastal town twenty years ago to run a small bookshop in the hills.',
        relationships: 'Arjun’s estranged confidant; the intended recipient of the forgotten letter.'
      }
    ],
    scenes: [
      {
        id: generateId(),
        intExt: 'EXT.',
        location: 'COASTAL RAILWAY PLATFORM',
        timeOfDay: 'DUSK',
        title: 'Arrival of the Storm',
        descriptionHtml:
          '<p>Heavy rain sheets diagonally across empty wooden benches. A single lantern swings from an iron bracket, casting long ripples across puddles on the stone platform.</p><p><strong>ARJUN</strong> steps out beneath the corrugated tin awning, checking his pocket watch against the station clock. The evening local glides past without stopping.</p>',
        dialogues: [
          {
            id: generateId(),
            characterId: meeraId,
            characterName: 'Meera',
            parenthetical: 'hurrying under an umbrella',
            text: 'Sir, the south signal box just went dark. Should I log a delay for the night express?'
          },
          {
            id: arjunId,
            characterId: arjunId,
            characterName: 'Arjun',
            parenthetical: 'without looking up from his watch',
            text: 'Log it at seven-twelve. And bring the archive register inside before the rain reaches the counter.'
          }
        ]
      },
      {
        id: generateId(),
        intExt: 'INT.',
        location: 'STATIONMASTER ARCHIVE ROOM',
        timeOfDay: 'NIGHT',
        title: 'The Tin Box',
        descriptionHtml:
          '<p>Water drips steadily from a timber beam into a brass bucket. Meera shines her flashlight along shelves packed with bound ledgers from the 1990s.</p><p>A loose shelf gives way. Arjun catches the ledger, but a small dented tin box hits the stone floor and pops open—revealing a folded blue envelope.</p>',
        dialogues: [
          {
            id: generateId(),
            characterId: meeraId,
            characterName: 'Meera',
            parenthetical: 'picking up the envelope carefully',
            text: 'It has no stamp. Just a name in ink—Rajan. Did someone leave this behind?'
          },
          {
            id: arjunId,
            characterId: arjunId,
            characterName: 'Arjun',
            parenthetical: 'quietly, staring at the handwriting',
            text: 'No. It was never meant to be left behind.'
          }
        ]
      },
      {
        id: generateId(),
        intExt: 'INT.',
        location: 'HILLSIDE BOOKSHOP',
        timeOfDay: 'MORNING',
        title: 'Twenty Years Late',
        descriptionHtml:
          '<p>Morning mist drifts past tall arched windows lined with secondhand paperbacks. Dust motes float in pale sunlight. <strong>RAJAN</strong> turns from the counter as the brass shop bell rings.</p>',
        dialogues: [
          {
            id: generateId(),
            characterId: rajanId,
            characterName: 'Rajan',
            parenthetical: 'stopping mid-sentence',
            text: 'You traveled all night through the storm just to hand me a piece of paper?'
          },
          {
            id: arjunId,
            characterId: arjunId,
            characterName: 'Arjun',
            parenthetical: '',
            text: 'It sat in my office for twenty monsoons, Rajan. I think we both waited long enough.'
          }
        ]
      }
    ],
    createdAt: threeDaysAgo,
    updatedAt: twoHoursAgo,
    lastEditedSection: 'document'
  };
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORIES_STORE)) {
        db.createObjectStore(STORIES_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
        db.createObjectStore(SETTINGS_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

function safeReadLocalStories() {
  try {
    const raw = localStorage.getItem(LS_STORIES_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function safeWriteLocalStories(stories) {
  try {
    localStorage.setItem(LS_STORIES_KEY, JSON.stringify(stories));
  } catch {
    // Ignore localStorage quota overflow; IndexedDB holds full data
  }
}

function safeReadLocalSettings() {
  try {
    const raw = localStorage.getItem(LS_SETTINGS_KEY);
    if (!raw) return null;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return null;
  }
}

function safeWriteLocalSettings(settings) {
  try {
    localStorage.setItem(LS_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage error
  }
}

export async function loadInitialData() {
  let stories = [];
  let settings = { ...DEFAULT_SETTINGS };
  let storageEngine = 'IndexedDB';

  try {
    const db = await openDatabase();
    const tx = db.transaction([STORIES_STORE, SETTINGS_STORE], 'readonly');
    const storiesReq = tx.objectStore(STORIES_STORE).getAll();
    const settingsReq = tx.objectStore(SETTINGS_STORE).get('preferences');

    const [idbStories, idbSettings] = await Promise.all([
      new Promise((res, rej) => {
        storiesReq.onsuccess = () => res(storiesReq.result || []);
        storiesReq.onerror = () => rej(storiesReq.error);
      }),
      new Promise((res, rej) => {
        settingsReq.onsuccess = () => res(settingsReq.result?.value || null);
        settingsReq.onerror = () => rej(settingsReq.error);
      })
    ]);

    db.close();

    const localStories = safeReadLocalStories();
    if (idbStories.length > 0) {
      stories = idbStories;
    } else if (localStories && localStories.length > 0) {
      stories = localStories;
    }

    const localSettings = safeReadLocalSettings();
    if (idbSettings) {
      settings = { ...DEFAULT_SETTINGS, ...idbSettings };
    } else if (localSettings) {
      settings = localSettings;
    }
  } catch {
    storageEngine = 'localStorage';
    stories = safeReadLocalStories() || [];
    settings = safeReadLocalSettings() || { ...DEFAULT_SETTINGS };
  }

  // Seed one realistic starter story only on the very first run ever
  let alreadyInitialized = false;
  try {
    alreadyInitialized = localStorage.getItem(LS_INITIALIZED_KEY) === 'true';
  } catch {
    alreadyInitialized = stories.length > 0;
  }

  if (!alreadyInitialized && stories.length === 0) {
    const starter = createStarterStory();
    stories = [starter];
    await saveAllStories(stories);
    try {
      localStorage.setItem(LS_INITIALIZED_KEY, 'true');
    } catch {
      // ignore
    }
  } else if (!alreadyInitialized) {
    try {
      localStorage.setItem(LS_INITIALIZED_KEY, 'true');
    } catch {
      // ignore
    }
  }

  stories.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
  return { stories, settings, storageEngine };
}

export async function saveStoryToStorage(story) {
  try {
    const db = await openDatabase();
    const tx = db.transaction([STORIES_STORE], 'readwrite');
    tx.objectStore(STORIES_STORE).put(story);
    await new Promise((res, rej) => {
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
    });
    db.close();
  } catch {
    // Fallback handled by mirror
  }

  const current = safeReadLocalStories() || [];
  const idx = current.findIndex((s) => s.id === story.id);
  const next = idx >= 0 ? current.map((s) => (s.id === story.id ? story : s)) : [story, ...current];
  safeWriteLocalStories(next);
}

export async function saveAllStories(stories) {
  try {
    const db = await openDatabase();
    const tx = db.transaction([STORIES_STORE], 'readwrite');
    const store = tx.objectStore(STORIES_STORE);
    store.clear();
    for (const story of stories) {
      store.put(story);
    }
    await new Promise((res, rej) => {
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
    });
    db.close();
  } catch {
    // Fallback handled below
  }
  safeWriteLocalStories(stories);
}

export async function deleteStoryFromStorage(storyId) {
  try {
    const db = await openDatabase();
    const tx = db.transaction([STORIES_STORE], 'readwrite');
    tx.objectStore(STORIES_STORE).delete(storyId);
    await new Promise((res, rej) => {
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
    });
    db.close();
  } catch {
    // Fallback handled below
  }

  const current = safeReadLocalStories() || [];
  safeWriteLocalStories(current.filter((s) => s.id !== storyId));
}

export async function saveSettingsToStorage(settings) {
  const merged = { ...DEFAULT_SETTINGS, ...settings };
  safeWriteLocalSettings(merged);
  try {
    const db = await openDatabase();
    const tx = db.transaction([SETTINGS_STORE], 'readwrite');
    tx.objectStore(SETTINGS_STORE).put({ id: 'preferences', value: merged });
    await new Promise((res, rej) => {
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
    });
    db.close();
  } catch {
    // localStorage already updated
  }
  return merged;
}
