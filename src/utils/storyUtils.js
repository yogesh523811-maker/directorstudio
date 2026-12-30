export const GENRES = [
  'Drama',
  'Thriller',
  'Sci-Fi',
  'Mystery',
  'Romance',
  'Comedy',
  'Action',
  'Crime',
  'Horror',
  'Historical',
  'Fantasy',
  'Documentary',
  'Family',
  'Animation'
];

export const LANGUAGES = [
  'English',
  'Hindi',
  'Tamil',
  'Telugu',
  'Malayalam',
  'Kannada',
  'Spanish',
  'French',
  'Japanese',
  'Korean',
  'German',
  'Other'
];

export const STORY_TYPES = [
  'Feature Film',
  'Short Film',
  'Web Series',
  'Pilot Episode',
  'Documentary',
  'Anthology',
  'Stage Play',
  'Treatment'
];

export const INT_EXT_OPTIONS = ['INT.', 'EXT.', 'INT./EXT.'];

export const TIME_OF_DAY_OPTIONS = [
  'DAY',
  'NIGHT',
  'DAWN',
  'DUSK',
  'MORNING',
  'EVENING',
  'CONTINUOUS',
  'LATER',
  'MOMENTS LATER'
];

export const CHARACTER_ROLES = [
  'Protagonist',
  'Antagonist',
  'Supporting',
  'Mentor',
  'Love Interest',
  'Foil',
  'Comic Relief',
  'Narrator',
  'Cameo'
];

export const WRITING_FONTS = [
  {
    id: 'courier-prime',
    label: 'Courier Prime (Screenplay)',
    value: "'Courier Prime', 'Courier New', Courier, monospace"
  },
  {
    id: 'inter',
    label: 'Inter (Modern Clean)',
    value: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
  },
  {
    id: 'georgia',
    label: 'Georgia (Classic Serif)',
    value: "Georgia, 'Times New Roman', serif"
  },
  {
    id: 'merriweather',
    label: 'Merriweather (Editorial)',
    value: "'Merriweather', Georgia, serif"
  },
  {
    id: 'times',
    label: 'Times New Roman',
    value: "'Times New Roman', Times, serif"
  },
  {
    id: 'arial',
    label: 'Arial',
    value: 'Arial, Helvetica, sans-serif'
  }
];

export const FONT_SIZES = [10, 11, 12, 13, 14, 16, 18, 20, 24, 28, 32];

export function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function stripHtml(html) {
  if (!html) return '';
  if (typeof document === 'undefined' || typeof Node === 'undefined') {
    return String(html)
      .replace(/<\/(p|div|h1|h2|h3|h4|blockquote|li|tr)>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .trim();
  }

  const withBreaks = String(html)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h1|h2|h3|h4|h5|h6|blockquote|li|tr)>/gi, '\n');

  const container = document.createElement('div');
  container.innerHTML = withBreaks;
  const text = container.textContent || container.innerText || '';
  return text.replace(/\u00A0/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Parse rich HTML into structured document blocks for clean DOCX, PDF, and TXT export.
 */
export function htmlToBlocks(html) {
  if (!html || typeof document === 'undefined' || typeof Node === 'undefined') {
    const plain = stripHtml(html);
    return plain
      ? plain.split(/\n+/).map((line) => ({
          type: 'p',
          align: 'left',
          runs: [{ text: line, bold: false, italic: false, underline: false }]
        }))
      : [];
  }

  const container = document.createElement('div');
  container.innerHTML = html;
  const blocks = [];

  function normalizeAlign(el) {
    const styleAlign = el?.style?.textAlign || el?.getAttribute?.('align') || '';
    if (['left', 'center', 'right', 'justify'].includes(styleAlign.toLowerCase())) {
      return styleAlign.toLowerCase();
    }
    return 'left';
  }

  function extractRuns(node, activeStyle = { bold: false, italic: false, underline: false }) {
    const runs = [];
    if (!node) return runs;

    if (node.nodeType === Node.TEXT_NODE) {
      const value = (node.textContent || '').replace(/\u00A0/g, ' ');
      if (value.length > 0) {
        runs.push({ text: value, ...activeStyle });
      }
      return runs;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return runs;

    const tag = node.tagName.toLowerCase();
    if (tag === 'br') {
      runs.push({ text: '\n', ...activeStyle });
      return runs;
    }

    const style = node.style || {};
    const nextStyle = {
      bold:
        activeStyle.bold ||
        tag === 'b' ||
        tag === 'strong' ||
        style.fontWeight === 'bold' ||
        Number(style.fontWeight) >= 600,
      italic: activeStyle.italic || tag === 'i' || tag === 'em' || style.fontStyle === 'italic',
      underline:
        activeStyle.underline ||
        tag === 'u' ||
        (style.textDecoration && style.textDecoration.includes('underline'))
    };

    for (const child of Array.from(node.childNodes)) {
      runs.push(...extractRuns(child, nextStyle));
    }
    return runs;
  }

  function walk(node) {
    if (!node) return;
    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node.textContent || '').replace(/\u00A0/g, ' ').trim();
      if (text) {
        blocks.push({
          type: 'p',
          align: 'left',
          runs: [{ text, bold: false, italic: false, underline: false }]
        });
      }
      return;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const tag = node.tagName.toLowerCase();

    if (tag === 'ul' || tag === 'ol') {
      const ordered = tag === 'ol';
      let index = 1;
      for (const child of Array.from(node.children)) {
        if (child.tagName.toLowerCase() === 'li') {
          const runs = extractRuns(child);
          blocks.push({
            type: 'li',
            ordered,
            index,
            align: normalizeAlign(child),
            runs: runs.length ? runs : [{ text: '', bold: false, italic: false, underline: false }]
          });
          index += 1;
        }
      }
      return;
    }

    if (['h1', 'h2', 'h3', 'h4', 'blockquote', 'p'].includes(tag)) {
      const blockType = tag === 'h4' ? 'h3' : tag;
      const runs = extractRuns(node);
      const plain = runs.map((r) => r.text).join('').trim();
      if (plain || blockType === 'p') {
        blocks.push({
          type: blockType,
          align: normalizeAlign(node),
          runs: runs.length ? runs : [{ text: '', bold: false, italic: false, underline: false }]
        });
      }
      return;
    }

    if (tag === 'div') {
      const hasBlockChildren = Array.from(node.children).some((c) =>
        ['p', 'div', 'h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'blockquote'].includes(
          c.tagName.toLowerCase()
        )
      );
      if (hasBlockChildren) {
        for (const child of Array.from(node.childNodes)) {
          walk(child);
        }
      } else {
        const runs = extractRuns(node);
        const plain = runs.map((r) => r.text).join('').trim();
        if (plain) {
          blocks.push({
            type: 'p',
            align: normalizeAlign(node),
            runs
          });
        }
      }
      return;
    }

    // Fallback inline root nodes
    const runs = extractRuns(node);
    const plain = runs.map((r) => r.text).join('').trim();
    if (plain) {
      blocks.push({ type: 'p', align: 'left', runs });
    }
  }

  for (const child of Array.from(container.childNodes)) {
    walk(child);
  }

  return blocks.filter((b) => b.runs.some((r) => r.text.trim().length > 0));
}

export function countWords(text) {
  if (!text) return 0;
  const cleaned = String(text).trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function countCharacters(text, includeSpaces = true) {
  if (!text) return 0;
  return includeSpaces ? text.length : text.replace(/\s+/g, '').length;
}

export function formatSceneHeading(scene) {
  if (!scene) return 'INT. UNTITLED LOCATION - DAY';
  const intExt = (scene.intExt || 'INT.').trim();
  const location = (scene.location || 'UNTITLED LOCATION').trim().toUpperCase();
  const timeOfDay = (scene.timeOfDay || 'DAY').trim().toUpperCase();
  return `${intExt} ${location} - ${timeOfDay}`;
}

export function getStoryStats(story, defaultTargetWords = 3000) {
  if (!story) {
    return {
      documentWords: 0,
      documentChars: 0,
      sceneWords: 0,
      dialogueWords: 0,
      totalWords: 0,
      totalChars: 0,
      sceneCount: 0,
      characterCount: 0,
      dialogueCount: 0,
      targetWords: defaultTargetWords,
      progressPercent: 0
    };
  }

  const docPlain = stripHtml(story.documentHtml || '');
  const documentWords = countWords(docPlain);
  const documentChars = countCharacters(docPlain, true);

  let sceneWords = 0;
  let sceneChars = 0;
  let dialogueWords = 0;
  let dialogueChars = 0;
  let dialogueCount = 0;

  const scenes = Array.isArray(story.scenes) ? story.scenes : [];
  for (const scene of scenes) {
    const descPlain = stripHtml(scene.descriptionHtml || '');
    sceneWords += countWords(descPlain);
    sceneChars += countCharacters(descPlain, true);

    const dialogues = Array.isArray(scene.dialogues) ? scene.dialogues : [];
    dialogueCount += dialogues.length;
    for (const d of dialogues) {
      const lineText = `${d.characterName || ''} ${d.parenthetical || ''} ${d.text || ''}`;
      dialogueWords += countWords(lineText);
      dialogueChars += countCharacters(d.text || '', true);
    }
  }

  const totalWords = documentWords + sceneWords + dialogueWords;
  const totalChars = documentChars + sceneChars + dialogueChars;
  const targetWords = Math.max(250, Number(story.targetWordCount) || Number(defaultTargetWords) || 3000);
  const progressPercent = Math.min(100, Math.round((totalWords / targetWords) * 100));

  return {
    documentWords,
    documentChars,
    sceneWords,
    dialogueWords,
    totalWords,
    totalChars,
    sceneCount: scenes.length,
    characterCount: Array.isArray(story.characters) ? story.characters.length : 0,
    dialogueCount,
    targetWords,
    progressPercent
  };
}

export function formatDate(isoString) {
  if (!isoString) return 'Just now';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

export function formatRelativeTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(isoString);
}

export function sanitizeFilename(name) {
  return (name || 'untitled-story')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'untitled-story';
}
