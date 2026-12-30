import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  Film,
  MessageSquarePlus,
  Plus,
  Trash2,
  UserPlus,
  X
} from 'lucide-react';
import { formatSceneHeading, generateId, stripHtml } from '../utils/storyUtils';

export default function DialogueStudio({
  story,
  initialSceneId = null,
  onUpdateStory,
  onGoToScenes
}) {
  const scenes = Array.isArray(story.scenes) ? story.scenes : [];
  const characters = Array.isArray(story.characters) ? story.characters : [];

  const [selectedSceneId, setSelectedSceneId] = useState(
    initialSceneId || scenes[0]?.id || ''
  );
  const [viewMode, setViewMode] = useState('scene'); // 'scene' | 'all'

  // Composer state
  const [characterChoice, setCharacterChoice] = useState(characters[0]?.id || '__custom__');
  const [customCharacterName, setCustomCharacterName] = useState('');
  const [parenthetical, setParenthetical] = useState('');
  const [dialogueText, setDialogueText] = useState('');
  const [composerError, setComposerError] = useState('');

  // Inline edit state
  const [editingBlock, setEditingBlock] = useState(null); // { sceneId, id, characterId, characterName, parenthetical, text }

  useEffect(() => {
    if (initialSceneId && scenes.some((s) => s.id === initialSceneId)) {
      setSelectedSceneId(initialSceneId);
    } else if (!scenes.some((s) => s.id === selectedSceneId)) {
      setSelectedSceneId(scenes[0]?.id || '');
    }
  }, [initialSceneId, scenes, selectedSceneId]);

  useEffect(() => {
    if (
      characterChoice !== '__custom__' &&
      !characters.some((c) => c.id === characterChoice)
    ) {
      setCharacterChoice(characters[0]?.id || '__custom__');
    }
  }, [characters, characterChoice]);

  const activeScene = scenes.find((s) => s.id === selectedSceneId) || scenes[0] || null;

  function handleCreateQuickScene() {
    const newScene = {
      id: generateId(),
      intExt: 'INT.',
      location: 'OPENING LOCATION',
      timeOfDay: 'DAY',
      title: 'Opening Scene',
      descriptionHtml: '<p></p>',
      dialogues: []
    };
    onUpdateStory({ scenes: [...scenes, newScene] });
    setSelectedSceneId(newScene.id);
  }

  function handleAddDialogue(e) {
    e.preventDefault();
    if (!activeScene) return;

    let resolvedCharId = null;
    let resolvedCharName = '';
    let nextCharacters = characters;

    if (characterChoice === '__custom__') {
      if (!customCharacterName.trim()) {
        setComposerError('Please enter a character name or select a character.');
        return;
      }
      resolvedCharName = customCharacterName.trim();
      const existingMatch = characters.find(
        (c) => c.name.toLowerCase() === resolvedCharName.toLowerCase()
      );
      if (existingMatch) {
        resolvedCharId = existingMatch.id;
        resolvedCharName = existingMatch.name;
      } else {
        const newChar = {
          id: generateId(),
          name: resolvedCharName,
          age: '',
          role: 'Supporting',
          personality: '',
          appearance: '',
          background: '',
          relationships: ''
        };
        resolvedCharId = newChar.id;
        nextCharacters = [...characters, newChar];
      }
    } else {
      const picked = characters.find((c) => c.id === characterChoice);
      if (!picked) {
        setComposerError('Please select a character.');
        return;
      }
      resolvedCharId = picked.id;
      resolvedCharName = picked.name;
    }

    if (!dialogueText.trim()) {
      setComposerError('Please enter dialogue lines.');
      return;
    }

    setComposerError('');
    const newDialogue = {
      id: generateId(),
      characterId: resolvedCharId,
      characterName: resolvedCharName,
      parenthetical: parenthetical.trim(),
      text: dialogueText.trim()
    };

    const nextScenes = scenes.map((sc) =>
      sc.id === activeScene.id
        ? { ...sc, dialogues: [...(sc.dialogues || []), newDialogue] }
        : sc
    );

    onUpdateStory({
      scenes: nextScenes,
      characters: nextCharacters
    });

    setDialogueText('');
    setParenthetical('');
    if (characterChoice === '__custom__') {
      setCustomCharacterName('');
      setCharacterChoice(resolvedCharId);
    }
  }

  function handleDeleteDialogue(sceneId, dialogueId) {
    const nextScenes = scenes.map((sc) =>
      sc.id === sceneId
        ? { ...sc, dialogues: (sc.dialogues || []).filter((d) => d.id !== dialogueId) }
        : sc
    );
    onUpdateStory({ scenes: nextScenes });
    if (editingBlock?.id === dialogueId) {
      setEditingBlock(null);
    }
  }

  function handleMoveDialogue(sceneId, index, direction) {
    const scene = scenes.find((s) => s.id === sceneId);
    if (!scene) return;
    const list = [...(scene.dialogues || [])];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const [moved] = list.splice(index, 1);
    list.splice(targetIdx, 0, moved);

    const nextScenes = scenes.map((sc) =>
      sc.id === sceneId ? { ...sc, dialogues: list } : sc
    );
    onUpdateStory({ scenes: nextScenes });
  }

  function startEditDialogue(sceneId, dialogue) {
    setEditingBlock({
      sceneId,
      id: dialogue.id,
      characterId: dialogue.characterId || '',
      characterName: dialogue.characterName || '',
      parenthetical: dialogue.parenthetical || '',
      text: dialogue.text || ''
    });
  }

  function handleSaveInlineEdit(e) {
    e.preventDefault();
    if (!editingBlock || !editingBlock.text.trim()) return;

    const picked = characters.find((c) => c.id === editingBlock.characterId);
    const updatedName = picked ? picked.name : editingBlock.characterName.trim() || 'CHARACTER';

    const nextScenes = scenes.map((sc) => {
      if (sc.id !== editingBlock.sceneId) return sc;
      return {
        ...sc,
        dialogues: (sc.dialogues || []).map((d) =>
          d.id === editingBlock.id
            ? {
                ...d,
                characterId: picked ? picked.id : d.characterId,
                characterName: updatedName,
                parenthetical: editingBlock.parenthetical.trim(),
                text: editingBlock.text.trim()
              }
            : d
        )
      };
    });

    onUpdateStory({ scenes: nextScenes });
    setEditingBlock(null);
  }

  function handleKeyDownDialogue(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      handleAddDialogue(e);
    }
  }

  const scenesToRender =
    viewMode === 'all' ? scenes : activeScene ? [activeScene] : [];

  if (scenes.length === 0) {
    return (
      <div className="mds-page">
        <div className="mds-empty">
          <Film size={28} color="#0284C7" />
          <h3>No Scenes Yet for Dialogue</h3>
          <p>
            Screenplay dialogues live inside scenes. Create Scene 1 right now or organize your
            scenes first.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="mds-btn mds-btn-primary" onClick={handleCreateQuickScene}>
              <Plus size={16} />
              <span>Create Scene 1 &amp; Start Dialogue</span>
            </button>
            <button type="button" className="mds-btn mds-btn-outline" onClick={onGoToScenes}>
              <span>Go to Scenes Manager</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mds-dialogue-layout">
      {/* Left Dialogue Composer Panel */}
      <aside className="mds-panel" style={{ alignSelf: 'start', position: 'sticky', top: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <MessageSquarePlus size={18} color="#0284C7" />
          <h2 style={{ margin: 0, fontSize: 16 }}>Write Screenplay Dialogue</h2>
        </div>

        <form onSubmit={handleAddDialogue} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
          {composerError && (
            <div
              style={{
                backgroundColor: 'var(--danger-bg)',
                border: '1px solid var(--danger-border)',
                color: 'var(--danger)',
                padding: '8px 10px',
                borderRadius: 6,
                fontSize: 12.5
              }}
            >
              {composerError}
            </div>
          )}

          <div className="mds-form-group">
            <label className="mds-label" htmlFor="dlg-scene-select">
              Target Scene
            </label>
            <select
              id="dlg-scene-select"
              className="mds-select"
              value={activeScene?.id || ''}
              onChange={(e) => setSelectedSceneId(e.target.value)}
            >
              {scenes.map((sc, idx) => (
                <option key={sc.id} value={sc.id}>
                  Scene {idx + 1}: {formatSceneHeading(sc)}
                </option>
              ))}
            </select>
          </div>

          <div className="mds-form-group">
            <label className="mds-label" htmlFor="dlg-character-select">
              Select Character
            </label>
            <select
              id="dlg-character-select"
              className="mds-select"
              value={characterChoice}
              onChange={(e) => setCharacterChoice(e.target.value)}
            >
              {characters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.role ? `(${c.role})` : ''}
                </option>
              ))}
              <option value="__custom__">+ Add New Speaking Character...</option>
            </select>
          </div>

          {characterChoice === '__custom__' && (
            <div className="mds-form-group">
              <label className="mds-label" htmlFor="dlg-custom-char">
                New Character Name *
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <UserPlus size={15} color="#0284C7" />
                <input
                  id="dlg-custom-char"
                  type="text"
                  className="mds-input"
                  placeholder="e.g., Station Guard"
                  value={customCharacterName}
                  onChange={(e) => setCustomCharacterName(e.target.value)}
                />
              </div>
              <span className="mds-help">Automatically adds this character to your story cast.</span>
            </div>
          )}

          <div className="mds-form-group">
            <label className="mds-label" htmlFor="dlg-parenthetical">
              Delivery Note / Parenthetical (Optional)
            </label>
            <input
              id="dlg-parenthetical"
              type="text"
              className="mds-input"
              placeholder="e.g., quietly, looking at the clock"
              value={parenthetical}
              onChange={(e) => setParenthetical(e.target.value)}
            />
          </div>

          <div className="mds-form-group">
            <label className="mds-label" htmlFor="dlg-text">
              Dialogue Lines *
            </label>
            <textarea
              id="dlg-text"
              className="mds-textarea"
              rows={5}
              placeholder="Enter spoken dialogue..."
              value={dialogueText}
              onChange={(e) => setDialogueText(e.target.value)}
              onKeyDown={handleKeyDownDialogue}
            />
            <span className="mds-help">Tip: Press Ctrl+Enter to add line quickly.</span>
          </div>

          <button type="submit" className="mds-btn mds-btn-primary">
            <Plus size={16} />
            <span>Add Dialogue Line</span>
          </button>
        </form>
      </aside>

      {/* Right Screenplay Format Display */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div
          style={{
            backgroundColor: 'var(--bg-page)',
            border: '1px solid var(--border-light)',
            borderRadius: 8,
            padding: '10px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap'
          }}
        >
          <div style={{ fontSize: 13.5, fontWeight: 600 }}>
            Screenplay Format View
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={`mds-btn mds-btn-sm ${
                viewMode === 'scene' ? 'mds-btn-primary' : 'mds-btn-outline'
              }`}
              onClick={() => setViewMode('scene')}
            >
              Active Scene Only
            </button>
            <button
              type="button"
              className={`mds-btn mds-btn-sm ${
                viewMode === 'all' ? 'mds-btn-primary' : 'mds-btn-outline'
              }`}
              onClick={() => setViewMode('all')}
            >
              All Scenes ({scenes.length})
            </button>
          </div>
        </div>

        <div className="mds-screenplay-sheet">
          {scenesToRender.map((scene) => {
            const sceneNum = scenes.findIndex((s) => s.id === scene.id) + 1;
            const actionText = stripHtml(scene.descriptionHtml || '');
            const dialogues = Array.isArray(scene.dialogues) ? scene.dialogues : [];

            return (
              <div key={scene.id} style={{ marginBottom: 38 }}>
                <div className="mds-sp-slugline">
                  SCENE {sceneNum} — {formatSceneHeading(scene)}
                </div>

                {actionText && (
                  <div className="mds-sp-action">
                    {actionText.split(/\n+/).map((para, i) => (
                      <p key={i} style={{ margin: '0 0 10px' }}>
                        {para}
                      </p>
                    ))}
                  </div>
                )}

                {dialogues.length === 0 ? (
                  <div
                    style={{
                      textAlign: 'center',
                      padding: '24px 16px',
                      color: 'var(--text-muted)',
                      fontFamily: 'var(--font-ui)',
                      fontSize: 13,
                      border: '1px dashed var(--sky-border)',
                      borderRadius: 7,
                      backgroundColor: 'var(--bg-secondary)'
                    }}
                  >
                    No dialogues in Scene {sceneNum} yet. Select a character on the left to write the first line.
                  </div>
                ) : (
                  dialogues.map((d, dIndex) => {
                    const isEditingThis = editingBlock?.id === d.id;

                    if (isEditingThis) {
                      return (
                        <form
                          key={d.id}
                          onSubmit={handleSaveInlineEdit}
                          style={{
                            backgroundColor: 'var(--bg-secondary)',
                            border: '1px solid var(--sky-primary)',
                            borderRadius: 8,
                            padding: 14,
                            margin: '12px 0',
                            fontFamily: 'var(--font-ui)'
                          }}
                        >
                          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--sky-deep)', marginBottom: 8 }}>
                            Edit Dialogue Line
                          </div>
                          <div className="mds-form-grid" style={{ gap: 10 }}>
                            <div className="mds-form-group">
                              <label className="mds-label" style={{ fontSize: 12 }}>
                                Character
                              </label>
                              <select
                                className="mds-select"
                                value={editingBlock.characterId || ''}
                                onChange={(e) => {
                                  const picked = characters.find((c) => c.id === e.target.value);
                                  setEditingBlock({
                                    ...editingBlock,
                                    characterId: e.target.value,
                                    characterName: picked ? picked.name : editingBlock.characterName
                                  });
                                }}
                              >
                                {characters.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.name}
                                  </option>
                                ))}
                                {!characters.some((c) => c.id === editingBlock.characterId) && (
                                  <option value={editingBlock.characterId}>
                                    {editingBlock.characterName}
                                  </option>
                                )}
                              </select>
                            </div>
                            <div className="mds-form-group">
                              <label className="mds-label" style={{ fontSize: 12 }}>
                                Parenthetical
                              </label>
                              <input
                                type="text"
                                className="mds-input"
                                value={editingBlock.parenthetical}
                                onChange={(e) =>
                                  setEditingBlock({
                                    ...editingBlock,
                                    parenthetical: e.target.value
                                  })
                                }
                              />
                            </div>
                            <div className="mds-form-group full">
                              <label className="mds-label" style={{ fontSize: 12 }}>
                                Dialogue
                              </label>
                              <textarea
                                className="mds-textarea"
                                rows={3}
                                value={editingBlock.text}
                                onChange={(e) =>
                                  setEditingBlock({ ...editingBlock, text: e.target.value })
                                }
                                autoFocus
                              />
                            </div>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 10 }}>
                            <button
                              type="button"
                              className="mds-btn mds-btn-outline mds-btn-sm"
                              onClick={() => setEditingBlock(null)}
                            >
                              <X size={13} />
                              <span>Cancel</span>
                            </button>
                            <button type="submit" className="mds-btn mds-btn-primary mds-btn-sm">
                              <Check size={13} />
                              <span>Save Line</span>
                            </button>
                          </div>
                        </form>
                      );
                    }

                    return (
                      <div key={d.id} className="mds-sp-dialogue-block">
                        <div className="mds-sp-character">
                          {(d.characterName || 'CHARACTER').toUpperCase()}
                        </div>
                        {d.parenthetical && d.parenthetical.trim() && (
                          <div className="mds-sp-parenthetical">
                            ({d.parenthetical.trim().replace(/^\(|\)$/g, '')})
                          </div>
                        )}
                        <div className="mds-sp-line">{d.text}</div>

                        <div className="mds-sp-block-actions">
                          <button
                            type="button"
                            className="mds-icon-btn"
                            disabled={dIndex === 0}
                            onClick={() => handleMoveDialogue(scene.id, dIndex, -1)}
                            title="Move dialogue up"
                            aria-label="Move dialogue up"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            className="mds-icon-btn"
                            disabled={dIndex === dialogues.length - 1}
                            onClick={() => handleMoveDialogue(scene.id, dIndex, 1)}
                            title="Move dialogue down"
                            aria-label="Move dialogue down"
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            className="mds-icon-btn"
                            onClick={() => startEditDialogue(scene.id, d)}
                            title="Edit dialogue"
                            aria-label="Edit dialogue"
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            className="mds-icon-btn danger"
                            onClick={() => handleDeleteDialogue(scene.id, d.id)}
                            title="Delete dialogue"
                            aria-label="Delete dialogue"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
