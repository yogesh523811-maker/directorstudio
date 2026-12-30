import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Film,
  GripVertical,
  MessageSquareText,
  Plus,
  Trash2
} from 'lucide-react';
import RichTextEditor from './RichTextEditor';
import {
  countWords,
  formatSceneHeading,
  generateId,
  INT_EXT_OPTIONS,
  stripHtml,
  TIME_OF_DAY_OPTIONS
} from '../utils/storyUtils';

export default function ScenesManager({
  story,
  writingFont,
  fontSize,
  onUpdateStory,
  onRequestDeleteScene,
  onOpenSceneDialogue
}) {
  const scenes = Array.isArray(story.scenes) ? story.scenes : [];
  const [selectedSceneId, setSelectedSceneId] = useState(scenes[0]?.id || null);
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);

  const activeSceneIndex = scenes.findIndex((s) => s.id === selectedSceneId);
  const selectedScene =
    activeSceneIndex >= 0 ? scenes[activeSceneIndex] : scenes[0] || null;
  const resolvedIndex = activeSceneIndex >= 0 ? activeSceneIndex : scenes.length > 0 ? 0 : -1;

  function handleAddScene() {
    const newScene = {
      id: generateId(),
      intExt: 'INT.',
      location: 'NEW LOCATION',
      timeOfDay: 'DAY',
      title: '',
      descriptionHtml: '<p></p>',
      dialogues: []
    };
    const nextScenes = [...scenes, newScene];
    onUpdateStory({ scenes: nextScenes });
    setSelectedSceneId(newScene.id);
  }

  function handleDuplicateScene(scene) {
    const copy = {
      ...scene,
      id: generateId(),
      title: scene.title ? `${scene.title} (Copy)` : '',
      dialogues: (scene.dialogues || []).map((d) => ({ ...d, id: generateId() }))
    };
    const idx = scenes.findIndex((s) => s.id === scene.id);
    const nextScenes = [...scenes];
    nextScenes.splice(idx + 1, 0, copy);
    onUpdateStory({ scenes: nextScenes });
    setSelectedSceneId(copy.id);
  }

  function handleUpdateScene(sceneId, patch) {
    const nextScenes = scenes.map((s) => (s.id === sceneId ? { ...s, ...patch } : s));
    onUpdateStory({ scenes: nextScenes });
  }

  function moveScene(fromIndex, toIndex) {
    if (toIndex < 0 || toIndex >= scenes.length || fromIndex === toIndex) return;
    const nextScenes = [...scenes];
    const [moved] = nextScenes.splice(fromIndex, 1);
    nextScenes.splice(toIndex, 0, moved);
    onUpdateStory({ scenes: nextScenes });
    setSelectedSceneId(moved.id);
  }

  function handleDragStart(e, sceneId) {
    setDraggedId(sceneId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', sceneId);
  }

  function handleDragOver(e, targetId) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverId !== targetId) {
      setDragOverId(targetId);
    }
  }

  function handleDrop(e, targetId) {
    e.preventDefault();
    const sourceId = draggedId || e.dataTransfer.getData('text/plain');
    setDraggedId(null);
    setDragOverId(null);
    if (!sourceId || sourceId === targetId) return;

    const fromIndex = scenes.findIndex((s) => s.id === sourceId);
    const toIndex = scenes.findIndex((s) => s.id === targetId);
    if (fromIndex !== -1 && toIndex !== -1) {
      moveScene(fromIndex, toIndex);
    }
  }

  function handleDragEnd() {
    setDraggedId(null);
    setDragOverId(null);
  }

  const scenePlainText = selectedScene ? stripHtml(selectedScene.descriptionHtml || '') : '';
  const sceneActionWords = countWords(scenePlainText);
  const sceneDialogueCount = selectedScene?.dialogues?.length || 0;

  return (
    <div className="mds-scenes-layout">
      {/* Left Scene List with Drag & Drop */}
      <aside className="mds-scene-sidebar" aria-label="Scene List">
        <div className="mds-scene-sidebar-head">
          <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>Scenes ({scenes.length})</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              Drag and drop to reorder
            </div>
          </div>
          <button type="button" className="mds-btn mds-btn-primary mds-btn-sm" onClick={handleAddScene}>
            <Plus size={14} />
            <span>Add Scene</span>
          </button>
        </div>

        <div className="mds-scene-list">
          {scenes.length === 0 ? (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
              No scenes yet. Click <strong>Add Scene</strong> to start structuring Scene 1.
            </div>
          ) : (
            scenes.map((scene, index) => {
              const isSelected = selectedScene?.id === scene.id;
              const isDragging = draggedId === scene.id;
              const isDragOver = dragOverId === scene.id && draggedId !== scene.id;
              const snippet = stripHtml(scene.descriptionHtml || '');

              return (
                <div
                  key={scene.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, scene.id)}
                  onDragOver={(e) => handleDragOver(e, scene.id)}
                  onDrop={(e) => handleDrop(e, scene.id)}
                  onDragEnd={handleDragEnd}
                  onClick={() => setSelectedSceneId(scene.id)}
                  className={`mds-scene-item ${isSelected ? 'active' : ''} ${
                    isDragging ? 'dragging' : ''
                  } ${isDragOver ? 'drag-over' : ''}`}
                >
                  <div className="mds-scene-item-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span
                        title="Drag to reorder scene"
                        style={{ color: 'var(--text-muted)', display: 'inline-flex', cursor: 'grab' }}
                      >
                        <GripVertical size={14} />
                      </span>
                      <span className="mds-scene-num">Scene {index + 1}</span>
                    </div>

                    <div
                      style={{ display: 'flex', alignItems: 'center', gap: 2 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        className="mds-icon-btn"
                        style={{ width: 24, height: 24 }}
                        disabled={index === 0}
                        onClick={() => moveScene(index, index - 1)}
                        title="Move scene up"
                        aria-label={`Move Scene ${index + 1} up`}
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        className="mds-icon-btn"
                        style={{ width: 24, height: 24 }}
                        disabled={index === scenes.length - 1}
                        onClick={() => moveScene(index, index + 1)}
                        title="Move scene down"
                        aria-label={`Move Scene ${index + 1} down`}
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        className="mds-icon-btn danger"
                        style={{ width: 24, height: 24 }}
                        onClick={() => onRequestDeleteScene(scene, index + 1)}
                        title="Delete scene"
                        aria-label={`Delete Scene ${index + 1}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="mds-scene-slug-preview">{formatSceneHeading(scene)}</div>

                  {scene.title && (
                    <div style={{ fontSize: 12, color: 'var(--sky-deep)', marginTop: 2, fontWeight: 500 }}>
                      {scene.title}
                    </div>
                  )}

                  <div
                    style={{
                      fontSize: 12,
                      color: 'var(--text-muted)',
                      marginTop: 4,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}
                  >
                    {snippet || 'Empty scene action...'}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Active Scene Writing Workspace */}
      <section className="mds-scene-editor-pane">
        {!selectedScene ? (
          <div className="mds-empty">
            <Film size={28} color="#0284C7" />
            <h3>Create Your First Scene</h3>
            <p>
              Break down your story into ordered scenes with INT./EXT. locations, DAY/NIGHT
              headings, action descriptions, and dialogues.
            </p>
            <button type="button" className="mds-btn mds-btn-primary" onClick={handleAddScene}>
              <Plus size={16} />
              <span>Add Scene 1</span>
            </button>
          </div>
        ) : (
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                marginBottom: 16,
                flexWrap: 'wrap'
              }}
            >
              <div>
                <span className="mds-badge" style={{ marginBottom: 4 }}>
                  Scene {resolvedIndex + 1} of {scenes.length}
                </span>
                <h2 style={{ margin: '4px 0 0', fontSize: 18 }}>
                  {selectedScene.title || `Scene ${resolvedIndex + 1}`}
                </h2>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="mds-btn mds-btn-secondary mds-btn-sm"
                  onClick={() => onOpenSceneDialogue(selectedScene.id)}
                >
                  <MessageSquareText size={14} />
                  <span>Write Dialogue ({sceneDialogueCount})</span>
                </button>
                <button
                  type="button"
                  className="mds-btn mds-btn-outline mds-btn-sm"
                  onClick={() => handleDuplicateScene(selectedScene)}
                >
                  <Copy size={14} />
                  <span>Duplicate</span>
                </button>
                <button
                  type="button"
                  className="mds-btn mds-btn-danger-outline mds-btn-sm"
                  onClick={() => onRequestDeleteScene(selectedScene, resolvedIndex + 1)}
                >
                  <Trash2 size={14} />
                  <span>Delete Scene</span>
                </button>
              </div>
            </div>

            {/* Scene Slugline Heading Builder */}
            <div className="mds-slugline-builder">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--sky-deep)' }}>
                  SCENE HEADING (SLUGLINE)
                </span>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {sceneActionWords} action words &bull; {sceneDialogueCount} dialogue lines
                </span>
              </div>

              <div className="mds-slugline-grid">
                <div>
                  <label className="mds-label" htmlFor="scene-int-ext" style={{ fontSize: 12 }}>
                    INT. / EXT.
                  </label>
                  <select
                    id="scene-int-ext"
                    className="mds-select"
                    value={selectedScene.intExt || 'INT.'}
                    onChange={(e) =>
                      handleUpdateScene(selectedScene.id, { intExt: e.target.value })
                    }
                  >
                    {INT_EXT_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mds-label" htmlFor="scene-location" style={{ fontSize: 12 }}>
                    Location
                  </label>
                  <input
                    id="scene-location"
                    type="text"
                    className="mds-input"
                    placeholder="e.g., RAILWAY STATION PLATFORM"
                    value={selectedScene.location || ''}
                    onChange={(e) =>
                      handleUpdateScene(selectedScene.id, { location: e.target.value })
                    }
                  />
                </div>

                <div>
                  <label className="mds-label" htmlFor="scene-time" style={{ fontSize: 12 }}>
                    DAY / NIGHT
                  </label>
                  <select
                    id="scene-time"
                    className="mds-select"
                    value={selectedScene.timeOfDay || 'DAY'}
                    onChange={(e) =>
                      handleUpdateScene(selectedScene.id, { timeOfDay: e.target.value })
                    }
                  >
                    {TIME_OF_DAY_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ marginTop: 10 }}>
                <label className="mds-label" htmlFor="scene-beat-title" style={{ fontSize: 12 }}>
                  Scene Beat / Short Label (Optional)
                </label>
                <input
                  id="scene-beat-title"
                  type="text"
                  className="mds-input"
                  placeholder="e.g., Arrival of the Storm"
                  value={selectedScene.title || ''}
                  onChange={(e) =>
                    handleUpdateScene(selectedScene.id, { title: e.target.value })
                  }
                />
              </div>

              <div className="mds-slugline-live" aria-label="Formatted scene heading">
                {formatSceneHeading(selectedScene)}
              </div>
            </div>

            {/* Scene Description & Action Writing Area */}
            <div>
              <div
                style={{
                  padding: '8px 14px',
                  backgroundColor: 'var(--bg-subtle)',
                  border: '1px solid var(--border-light)',
                  borderRadius: '8px 8px 0 0',
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: 'var(--text-primary)'
                }}
              >
                Scene Description &amp; Action
              </div>
              <RichTextEditor
                compact
                documentKey={`scene-${selectedScene.id}`}
                value={selectedScene.descriptionHtml || ''}
                onChange={(html) =>
                  handleUpdateScene(selectedScene.id, { descriptionHtml: html })
                }
                fontFamily={writingFont}
                fontSize={fontSize}
                placeholder="Describe the setting, character movement, camera framing, and visual actions in this scene..."
              />
            </div>

            {/* Scene Dialogue Summary */}
            <div
              style={{
                marginTop: 20,
                padding: 16,
                backgroundColor: 'var(--bg-secondary)',
                border: '1px solid var(--sky-border)',
                borderRadius: 8
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap'
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                    Scene {resolvedIndex + 1} Dialogues ({sceneDialogueCount})
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {sceneDialogueCount === 0
                      ? 'No dialogue lines added to this scene yet.'
                      : 'Preview of screenplay dialogues in this scene.'}
                  </div>
                </div>
                <button
                  type="button"
                  className="mds-btn mds-btn-primary mds-btn-sm"
                  onClick={() => onOpenSceneDialogue(selectedScene.id)}
                >
                  <MessageSquareText size={14} />
                  <span>
                    {sceneDialogueCount === 0 ? 'Add Dialogue' : 'Edit in Dialogue Studio'}
                  </span>
                </button>
              </div>

              {sceneDialogueCount > 0 && (
                <div
                  style={{
                    marginTop: 12,
                    backgroundColor: '#FFFFFF',
                    border: '1px solid var(--border-light)',
                    borderRadius: 6,
                    padding: '14px 18px',
                    fontFamily: 'var(--font-script)'
                  }}
                >
                  {(selectedScene.dialogues || []).slice(0, 3).map((d) => (
                    <div key={d.id} style={{ marginBottom: 12 }}>
                      <div style={{ textAlign: 'center', fontWeight: 700, fontSize: 12.5 }}>
                        {(d.characterName || 'CHARACTER').toUpperCase()}
                      </div>
                      {d.parenthetical && (
                        <div style={{ textAlign: 'center', fontStyle: 'italic', fontSize: 12, color: 'var(--text-secondary)' }}>
                          ({d.parenthetical.replace(/^\(|\)$/g, '')})
                        </div>
                      )}
                      <div style={{ maxWidth: '42ch', margin: '2px auto 0', fontSize: 12.5 }}>
                        {d.text}
                      </div>
                    </div>
                  ))}
                  {sceneDialogueCount > 3 && (
                    <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--sky-deep)', fontFamily: 'var(--font-ui)' }}>
                      + {sceneDialogueCount - 3} more dialogue lines in Dialogue Studio
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
