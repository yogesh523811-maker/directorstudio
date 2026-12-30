import React, { useMemo, useState } from 'react';
import { BookOpen, Edit3, Plus, Search, Trash2, UserPlus, Users, X } from 'lucide-react';
import ConfirmModal from './ConfirmModal';
import { CHARACTER_ROLES, generateId } from '../utils/storyUtils';

const EMPTY_FORM = {
  name: '',
  age: '',
  role: 'Supporting',
  personality: '',
  appearance: '',
  background: '',
  relationships: '',
  storyId: ''
};

export default function CharactersManager({
  mode = 'story', // 'story' | 'global'
  story = null,
  stories = [],
  onUpdateStoryCharacters,
  onAddCharacterToStory,
  onUpdateCharacterInStory,
  onDeleteCharacterInStory,
  onOpenStory
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [storyFilter, setStoryFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTarget, setEditingTarget] = useState(null); // { storyId, characterId } | null
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const allEntries = useMemo(() => {
    if (mode === 'story' && story) {
      const dialoguesByChar = new Map();
      for (const scene of story.scenes || []) {
        for (const d of scene.dialogues || []) {
          const key = d.characterId || (d.characterName || '').toLowerCase();
          dialoguesByChar.set(key, (dialoguesByChar.get(key) || 0) + 1);
        }
      }
      return (story.characters || []).map((c) => ({
        ...c,
        storyId: story.id,
        storyTitle: story.title,
        dialogueCount:
          (dialoguesByChar.get(c.id) || 0) +
          (dialoguesByChar.get((c.name || '').toLowerCase()) || 0)
      }));
    }

    const list = [];
    for (const s of stories) {
      for (const c of s.characters || []) {
        list.push({
          ...c,
          storyId: s.id,
          storyTitle: s.title || 'Untitled Story',
          dialogueCount: (s.scenes || []).reduce(
            (sum, sc) =>
              sum +
              (sc.dialogues || []).filter(
                (d) =>
                  d.characterId === c.id ||
                  (d.characterName || '').toLowerCase() === (c.name || '').toLowerCase()
              ).length,
            0
          )
        });
      }
    }
    return list;
  }, [mode, story, stories]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allEntries.filter((c) => {
      if (mode === 'global' && storyFilter !== 'All' && c.storyId !== storyFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (c.name || '').toLowerCase().includes(q) ||
        (c.role || '').toLowerCase().includes(q) ||
        (c.personality || '').toLowerCase().includes(q) ||
        (c.background || '').toLowerCase().includes(q) ||
        (c.relationships || '').toLowerCase().includes(q) ||
        (c.storyTitle || '').toLowerCase().includes(q)
      );
    });
  }, [allEntries, searchQuery, storyFilter, mode]);

  const siblingNamesForForm = useMemo(() => {
    const targetStory =
      mode === 'story' ? story : stories.find((s) => s.id === form.storyId) || null;
    if (!targetStory) return [];
    return (targetStory.characters || [])
      .filter((c) => !editingTarget || c.id !== editingTarget.characterId)
      .map((c) => c.name)
      .filter(Boolean);
  }, [mode, story, stories, form.storyId, editingTarget]);

  function openAddModal() {
    const defaultStoryId = mode === 'story' ? story?.id || '' : stories[0]?.id || '';
    setEditingTarget(null);
    setForm({ ...EMPTY_FORM, storyId: defaultStoryId });
    setFormError('');
    setModalOpen(true);
  }

  function openEditModal(charEntry) {
    setEditingTarget({ storyId: charEntry.storyId, characterId: charEntry.id });
    setForm({
      name: charEntry.name || '',
      age: charEntry.age || '',
      role: charEntry.role || 'Supporting',
      personality: charEntry.personality || '',
      appearance: charEntry.appearance || '',
      background: charEntry.background || '',
      relationships: charEntry.relationships || '',
      storyId: charEntry.storyId
    });
    setFormError('');
    setModalOpen(true);
  }

  function handleSaveCharacter(e) {
    e.preventDefault();
    if (!form.name.trim()) {
      setFormError('Character name is required.');
      return;
    }

    const payload = {
      id: editingTarget?.characterId || generateId(),
      name: form.name.trim(),
      age: form.age.trim(),
      role: form.role.trim() || 'Supporting',
      personality: form.personality.trim(),
      appearance: form.appearance.trim(),
      background: form.background.trim(),
      relationships: form.relationships.trim()
    };

    if (mode === 'story' && story && onUpdateStoryCharacters) {
      const existing = story.characters || [];
      const nextChars = editingTarget
        ? existing.map((c) => (c.id === payload.id ? payload : c))
        : [...existing, payload];
      onUpdateStoryCharacters(nextChars, editingTarget ? payload : null);
    } else if (mode === 'global') {
      const targetId = form.storyId;
      if (!targetId) {
        setFormError('Please select a story for this character.');
        return;
      }
      if (editingTarget) {
        onUpdateCharacterInStory(editingTarget.storyId, payload);
      } else {
        onAddCharacterToStory(targetId, payload);
      }
    }

    setModalOpen(false);
  }

  function confirmDeleteCharacter() {
    if (!deleteTarget) return;
    if (mode === 'story' && story && onUpdateStoryCharacters) {
      const nextChars = (story.characters || []).filter((c) => c.id !== deleteTarget.id);
      onUpdateStoryCharacters(nextChars);
    } else if (mode === 'global' && onDeleteCharacterInStory) {
      onDeleteCharacterInStory(deleteTarget.storyId, deleteTarget.id);
    }
    setDeleteTarget(null);
  }

  function insertRelationshipName(name) {
    const addition = form.relationships.trim() ? `${form.relationships.trim()}; ${name}: ` : `${name}: `;
    setForm((prev) => ({ ...prev, relationships: addition }));
  }

  return (
    <div className="mds-page" style={mode === 'story' ? { paddingTop: 22 } : undefined}>
      <div className="mds-page-header">
        <div>
          <h1 className="mds-page-title" style={mode === 'story' ? { fontSize: 20 } : undefined}>
            {mode === 'story' ? `Cast & Characters (${allEntries.length})` : 'Characters Directory'}
          </h1>
          <p className="mds-page-subtitle">
            {mode === 'story'
              ? `Build detailed character profiles, appearances, backstories, and relationships for "${story?.title}".`
              : 'Manage characters across all your film projects.'}
          </p>
        </div>

        <button
          type="button"
          className="mds-btn mds-btn-primary"
          onClick={openAddModal}
          disabled={mode === 'global' && stories.length === 0}
        >
          <UserPlus size={16} />
          <span>Add Character</span>
        </button>
      </div>

      <div className="mds-filter-bar">
        <div className="mds-search-wrap">
          <Search size={16} className="mds-search-icon" />
          <input
            type="search"
            className="mds-input"
            placeholder="Search character name, role, personality, or relationships..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search characters"
          />
        </div>

        {mode === 'global' && (
          <select
            className="mds-select mds-select-inline"
            value={storyFilter}
            onChange={(e) => setStoryFilter(e.target.value)}
            aria-label="Filter characters by story"
          >
            <option value="All">All Stories ({stories.length})</option>
            {stories.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title || 'Untitled Story'}
              </option>
            ))}
          </select>
        )}
      </div>

      {filteredEntries.length === 0 ? (
        <div className="mds-empty">
          <Users size={28} color="#0284C7" />
          <h3>
            {allEntries.length === 0 ? 'No characters created yet' : 'No matching characters found'}
          </h3>
          <p>
            {mode === 'global' && stories.length === 0
              ? 'Create a story first so you can build its cast and character sheets.'
              : 'Add characters with their age, role, personality, appearance, background, and relationships.'}
          </p>
          {(mode === 'story' || stories.length > 0) && allEntries.length === 0 && (
            <button type="button" className="mds-btn mds-btn-primary" onClick={openAddModal}>
              <Plus size={16} />
              <span>Add First Character</span>
            </button>
          )}
        </div>
      ) : (
        <div className="mds-char-grid">
          {filteredEntries.map((char) => (
            <article key={`${char.storyId}-${char.id}`} className="mds-char-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>{char.name}</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 5 }}>
                    <span className="mds-badge">{char.role || 'Supporting'}</span>
                    {char.age && <span className="mds-badge mds-badge-neutral">Age {char.age}</span>}
                    <span className="mds-badge mds-badge-neutral">
                      {char.dialogueCount} {char.dialogueCount === 1 ? 'Line' : 'Lines'}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 3 }}>
                  <button
                    type="button"
                    className="mds-icon-btn"
                    onClick={() => openEditModal(char)}
                    title="Edit character"
                    aria-label={`Edit ${char.name}`}
                  >
                    <Edit3 size={15} />
                  </button>
                  <button
                    type="button"
                    className="mds-icon-btn danger"
                    onClick={() => setDeleteTarget(char)}
                    title="Delete character"
                    aria-label={`Delete ${char.name}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              {mode === 'global' && (
                <div
                  style={{
                    fontSize: 12,
                    color: 'var(--sky-deep)',
                    backgroundColor: 'var(--bg-secondary)',
                    padding: '5px 9px',
                    borderRadius: 6,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8
                  }}
                >
                  <span>
                    Story: <strong>{char.storyTitle}</strong>
                  </span>
                  {onOpenStory && (
                    <button
                      type="button"
                      className="mds-btn mds-btn-ghost mds-btn-sm"
                      style={{ padding: '2px 6px', fontSize: 11.5 }}
                      onClick={() => onOpenStory(char.storyId, 'characters')}
                    >
                      <BookOpen size={12} />
                      <span>Open</span>
                    </button>
                  )}
                </div>
              )}

              {char.personality && (
                <div className="mds-char-field">
                  <strong>Personality:</strong> {char.personality}
                </div>
              )}
              {char.appearance && (
                <div className="mds-char-field">
                  <strong>Appearance:</strong> {char.appearance}
                </div>
              )}
              {char.background && (
                <div className="mds-char-field">
                  <strong>Background:</strong> {char.background}
                </div>
              )}
              {char.relationships && (
                <div className="mds-char-field">
                  <strong>Relationships:</strong> {char.relationships}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Character Modal */}
      {modalOpen && (
        <div className="mds-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="char-modal-title">
          <div className="mds-modal" style={{ maxWidth: 640 }}>
            <div className="mds-modal-header">
              <h2 id="char-modal-title" className="mds-modal-title">
                {editingTarget ? 'Edit Character Profile' : 'Add New Character'}
              </h2>
              <button
                type="button"
                className="mds-icon-btn"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveCharacter}>
              <div className="mds-modal-body">
                {formError && (
                  <div
                    style={{
                      backgroundColor: 'var(--danger-bg)',
                      border: '1px solid var(--danger-border)',
                      color: 'var(--danger)',
                      padding: '8px 12px',
                      borderRadius: 6,
                      fontSize: 13,
                      marginBottom: 14
                    }}
                  >
                    {formError}
                  </div>
                )}

                <div className="mds-form-grid">
                  {mode === 'global' && !editingTarget && (
                    <div className="mds-form-group full">
                      <label className="mds-label" htmlFor="char-story-select">
                        Belongs to Story *
                      </label>
                      <select
                        id="char-story-select"
                        className="mds-select"
                        value={form.storyId}
                        onChange={(e) => setForm({ ...form, storyId: e.target.value })}
                      >
                        {stories.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.title || 'Untitled Story'}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="mds-form-group">
                    <label className="mds-label" htmlFor="char-name">
                      Character Name *
                    </label>
                    <input
                      id="char-name"
                      type="text"
                      className="mds-input"
                      placeholder="e.g., Arjun"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      autoFocus
                      required
                    />
                  </div>

                  <div className="mds-form-group">
                    <label className="mds-label" htmlFor="char-age">
                      Age
                    </label>
                    <input
                      id="char-age"
                      type="text"
                      className="mds-input"
                      placeholder="e.g., 34 or Late 40s"
                      value={form.age}
                      onChange={(e) => setForm({ ...form, age: e.target.value })}
                    />
                  </div>

                  <div className="mds-form-group full">
                    <label className="mds-label" htmlFor="char-role">
                      Role
                    </label>
                    <input
                      id="char-role"
                      type="text"
                      list="character-role-presets"
                      className="mds-input"
                      placeholder="Select or type role (e.g., Protagonist, Antagonist)"
                      value={form.role}
                      onChange={(e) => setForm({ ...form, role: e.target.value })}
                    />
                    <datalist id="character-role-presets">
                      {CHARACTER_ROLES.map((r) => (
                        <option key={r} value={r} />
                      ))}
                    </datalist>
                  </div>

                  <div className="mds-form-group full">
                    <label className="mds-label" htmlFor="char-personality">
                      Personality
                    </label>
                    <textarea
                      id="char-personality"
                      className="mds-textarea"
                      rows={2}
                      placeholder="Core traits, temperament, flaws, motivations..."
                      value={form.personality}
                      onChange={(e) => setForm({ ...form, personality: e.target.value })}
                    />
                  </div>

                  <div className="mds-form-group full">
                    <label className="mds-label" htmlFor="char-appearance">
                      Appearance
                    </label>
                    <textarea
                      id="char-appearance"
                      className="mds-textarea"
                      rows={2}
                      placeholder="Wardrobe, physical build, posture, distinguishing marks..."
                      value={form.appearance}
                      onChange={(e) => setForm({ ...form, appearance: e.target.value })}
                    />
                  </div>

                  <div className="mds-form-group full">
                    <label className="mds-label" htmlFor="char-background">
                      Character Background
                    </label>
                    <textarea
                      id="char-background"
                      className="mds-textarea"
                      rows={2}
                      placeholder="Personal history, past turning points, occupation..."
                      value={form.background}
                      onChange={(e) => setForm({ ...form, background: e.target.value })}
                    />
                  </div>

                  <div className="mds-form-group full">
                    <label className="mds-label" htmlFor="char-relationships">
                      Character Relationships
                    </label>
                    {siblingNamesForForm.length > 0 && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                        <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          Quick-link cast:
                        </span>
                        {siblingNamesForForm.map((name) => (
                          <button
                            key={name}
                            type="button"
                            className="mds-badge"
                            style={{ cursor: 'pointer' }}
                            onClick={() => insertRelationshipName(name)}
                          >
                            + {name}
                          </button>
                        ))}
                      </div>
                    )}
                    <textarea
                      id="char-relationships"
                      className="mds-textarea"
                      rows={2}
                      placeholder="Connections, conflicts, alliances with other characters..."
                      value={form.relationships}
                      onChange={(e) => setForm({ ...form, relationships: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="mds-modal-footer">
                <button
                  type="button"
                  className="mds-btn mds-btn-outline"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="mds-btn mds-btn-primary">
                  {editingTarget ? 'Save Character' : 'Add Character'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.name || 'Character'}"?`}
        message="This removes the character profile from the story. Existing screenplay dialogue lines will remain intact."
        confirmLabel="Delete Character"
        onConfirm={confirmDeleteCharacter}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
