import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Clapperboard, Menu, X } from 'lucide-react';
import Sidebar from './components/Sidebar';
import DashboardView from './components/DashboardView';
import StoryForm from './components/StoryForm';
import StoryEditorView from './components/StoryEditorView';
import CharactersManager from './components/CharactersManager';
import SettingsView from './components/SettingsView';
import ConfirmModal from './components/ConfirmModal';
import {
  createStarterStory,
  DEFAULT_SETTINGS,
  deleteStoryFromStorage,
  loadInitialData,
  saveAllStories,
  saveSettingsToStorage,
  saveStoryToStorage
} from './storage/studioStorage';
import { generateId, sanitizeFilename } from './utils/storyUtils';

export default function App() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [storageEngine, setStorageEngine] = useState('IndexedDB');
  const [stories, setStories] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const [currentView, setCurrentView] = useState('dashboard'); // 'dashboard' | 'stories' | 'new-story' | 'characters' | 'recent' | 'settings' | 'editor'
  const [activeStoryId, setActiveStoryId] = useState(null);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [editingMetadataStory, setEditingMetadataStory] = useState(null);
  const [deleteStoryTarget, setDeleteStoryTarget] = useState(null);

  const [saveStatus, setSaveStatus] = useState('saved'); // 'saved' | 'saving' | 'unsaved'
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  const autoSaveTimerRef = useRef(null);
  const pendingStoryRef = useRef(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(''), 3000);
  }, []);

  // Load persisted stories and settings on mount
  useEffect(() => {
    let active = true;
    loadInitialData().then(({ stories: loadedStories, settings: loadedSettings, storageEngine: engine }) => {
      if (!active) return;
      setStories(loadedStories);
      setSettings(loadedSettings);
      setStorageEngine(engine);
      if (loadedStories[0]) {
        setActiveStoryId(loadedStories[0].id);
      }
      setIsLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Apply light mode theme variant
  useEffect(() => {
    if (settings.themeMode === 'soft-paper') {
      document.body.classList.add('theme-soft-paper');
    } else {
      document.body.classList.remove('theme-soft-paper');
    }
  }, [settings.themeMode]);

  const activeStory = useMemo(
    () => stories.find((s) => s.id === activeStoryId) || null,
    [stories, activeStoryId]
  );

  const totalCharactersCount = useMemo(
    () => stories.reduce((sum, s) => sum + (s.characters?.length || 0), 0),
    [stories]
  );

  const flushPendingSave = useCallback(async () => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    const pending = pendingStoryRef.current;
    if (!pending) return;

    setSaveStatus('saving');
    pendingStoryRef.current = null;
    await saveStoryToStorage(pending);
    setSaveStatus('saved');
    setLastSavedAt(Date.now());
  }, []);

  // Flush pending changes before browser refresh/close
  useEffect(() => {
    function handleBeforeUnload() {
      if (pendingStoryRef.current) {
        saveStoryToStorage(pendingStoryRef.current);
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  const handleUpdateActiveStory = useCallback(
    (patch, options = {}) => {
      if (!activeStoryId) return;

      setStories((prev) => {
        const nextList = prev.map((s) => {
          if (s.id !== activeStoryId) return s;
          const updated = {
            ...s,
            ...patch,
            updatedAt: options.silentTimestamp ? s.updatedAt : new Date().toISOString()
          };
          pendingStoryRef.current = updated;
          return updated;
        });
        return nextList;
      });

      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }

      if (settings.autoSaveEnabled) {
        setSaveStatus('saving');
        autoSaveTimerRef.current = setTimeout(() => {
          flushPendingSave();
        }, settings.autoSaveIntervalMs || 1500);
      } else {
        setSaveStatus('unsaved');
      }
    },
    [activeStoryId, settings.autoSaveEnabled, settings.autoSaveIntervalMs, flushPendingSave]
  );

  const handleManualSave = useCallback(async () => {
    if (pendingStoryRef.current) {
      await flushPendingSave();
    } else if (activeStory) {
      setSaveStatus('saving');
      await saveStoryToStorage(activeStory);
      setSaveStatus('saved');
      setLastSavedAt(Date.now());
    }
    showToast('Story saved.');
  }, [activeStory, flushPendingSave, showToast]);

  const handleNavigate = useCallback(
    async (navId) => {
      await flushPendingSave();
      setIsFocusMode(false);
      setCurrentView(navId);
    },
    [flushPendingSave]
  );

  const handleOpenStory = useCallback(
    async (storyId, initialTab = null) => {
      await flushPendingSave();
      if (initialTab) {
        setStories((prev) =>
          prev.map((s) => (s.id === storyId ? { ...s, lastEditedSection: initialTab } : s))
        );
      }
      setActiveStoryId(storyId);
      setSaveStatus('saved');
      setCurrentView('editor');
    },
    [flushPendingSave]
  );

  const handleCreateStory = useCallback(
    async (formData) => {
      await flushPendingSave();
      const nowIso = new Date().toISOString();
      const newStory = {
        id: generateId(),
        title: formData.title,
        genre: formData.genre,
        language: formData.language,
        storyType: formData.storyType,
        directorName: formData.directorName,
        description: formData.description,
        targetWordCount: formData.targetWordCount || settings.defaultTargetWords,
        documentFont: settings.writingFont,
        documentFontSize: settings.fontSize,
        documentHtml: '<p></p>',
        scenes: [],
        characters: [],
        createdAt: nowIso,
        updatedAt: nowIso,
        lastEditedSection: 'document'
      };

      await saveStoryToStorage(newStory);
      setStories((prev) => [newStory, ...prev]);
      setActiveStoryId(newStory.id);
      setSaveStatus('saved');
      setLastSavedAt(Date.now());
      setCurrentView('editor');
      showToast(`Created "${newStory.title}".`);
    },
    [flushPendingSave, settings, showToast]
  );

  const handleSaveMetadata = useCallback(
    async (formData) => {
      if (!editingMetadataStory) return;
      const updated = {
        ...editingMetadataStory,
        ...formData,
        updatedAt: new Date().toISOString()
      };
      await saveStoryToStorage(updated);
      setStories((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setEditingMetadataStory(null);
      showToast('Story details updated.');
    },
    [editingMetadataStory, showToast]
  );

  const handleDuplicateStory = useCallback(
    async (storyId) => {
      const source = stories.find((s) => s.id === storyId);
      if (!source) return;

      const nowIso = new Date().toISOString();
      const charIdMap = new Map();
      const clonedChars = (source.characters || []).map((c) => {
        const nextId = generateId();
        charIdMap.set(c.id, nextId);
        return { ...c, id: nextId };
      });

      const clonedScenes = (source.scenes || []).map((sc) => ({
        ...sc,
        id: generateId(),
        dialogues: (sc.dialogues || []).map((d) => ({
          ...d,
          id: generateId(),
          characterId: d.characterId ? charIdMap.get(d.characterId) || d.characterId : null
        }))
      }));

      const duplicate = {
        ...source,
        id: generateId(),
        title: `${source.title || 'Untitled Story'} (Copy)`,
        characters: clonedChars,
        scenes: clonedScenes,
        createdAt: nowIso,
        updatedAt: nowIso
      };

      await saveStoryToStorage(duplicate);
      setStories((prev) => [duplicate, ...prev]);
      showToast(`Duplicated "${source.title}".`);
    },
    [stories, showToast]
  );

  const confirmDeleteStory = useCallback(async () => {
    if (!deleteStoryTarget) return;
    const targetId = deleteStoryTarget.id;
    const targetTitle = deleteStoryTarget.title;

    await deleteStoryFromStorage(targetId);
    setStories((prev) => {
      const remaining = prev.filter((s) => s.id !== targetId);
      if (activeStoryId === targetId) {
        setActiveStoryId(remaining[0]?.id || null);
        if (currentView === 'editor') {
          setCurrentView('dashboard');
        }
      }
      return remaining;
    });

    setDeleteStoryTarget(null);
    showToast(`Deleted "${targetTitle}".`);
  }, [deleteStoryTarget, activeStoryId, currentView, showToast]);

  // Global Characters Handlers
  const handleAddCharacterToStory = useCallback(
    async (storyId, character) => {
      const target = stories.find((s) => s.id === storyId);
      if (!target) return;
      const updated = {
        ...target,
        characters: [...(target.characters || []), character],
        updatedAt: new Date().toISOString()
      };
      await saveStoryToStorage(updated);
      setStories((prev) => prev.map((s) => (s.id === storyId ? updated : s)));
      showToast(`Added character "${character.name}".`);
    },
    [stories, showToast]
  );

  const handleUpdateCharacterInStory = useCallback(
    async (storyId, character) => {
      const target = stories.find((s) => s.id === storyId);
      if (!target) return;
      const syncedScenes = (target.scenes || []).map((sc) => ({
        ...sc,
        dialogues: (sc.dialogues || []).map((d) =>
          d.characterId === character.id ? { ...d, characterName: character.name } : d
        )
      }));
      const updated = {
        ...target,
        characters: (target.characters || []).map((c) =>
          c.id === character.id ? character : c
        ),
        scenes: syncedScenes,
        updatedAt: new Date().toISOString()
      };
      await saveStoryToStorage(updated);
      setStories((prev) => prev.map((s) => (s.id === storyId ? updated : s)));
      showToast(`Updated character "${character.name}".`);
    },
    [stories, showToast]
  );

  const handleDeleteCharacterInStory = useCallback(
    async (storyId, characterId) => {
      const target = stories.find((s) => s.id === storyId);
      if (!target) return;
      const updated = {
        ...target,
        characters: (target.characters || []).filter((c) => c.id !== characterId),
        updatedAt: new Date().toISOString()
      };
      await saveStoryToStorage(updated);
      setStories((prev) => prev.map((s) => (s.id === storyId ? updated : s)));
      showToast('Character removed.');
    },
    [stories, showToast]
  );

  const handleUpdateSettings = useCallback(async (nextSettings) => {
    const saved = await saveSettingsToStorage(nextSettings);
    setSettings(saved);
  }, []);

  const handleExportBackup = useCallback(() => {
    const payload = {
      app: 'My Director Studio',
      exportedAt: new Date().toISOString(),
      settings,
      stories
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-director-studio-backup-${sanitizeFilename(
      new Date().toISOString().slice(0, 10)
    )}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Studio backup downloaded.');
  }, [settings, stories, showToast]);

  const handleImportBackup = useCallback(
    async (jsonText) => {
      try {
        const parsed = JSON.parse(jsonText);
        const importedStories = Array.isArray(parsed.stories) ? parsed.stories : [];
        if (importedStories.length === 0) {
          showToast('Backup file did not contain any stories.');
          return;
        }
        await saveAllStories(importedStories);
        setStories(importedStories);
        setActiveStoryId(importedStories[0]?.id || null);
        if (parsed.settings) {
          const mergedSettings = await saveSettingsToStorage(parsed.settings);
          setSettings(mergedSettings);
        }
        showToast(`Imported ${importedStories.length} stories from backup.`);
      } catch {
        showToast('Invalid JSON backup file.');
      }
    },
    [showToast]
  );

  const handleLoadSampleStory = useCallback(async () => {
    const sample = createStarterStory();
    await saveStoryToStorage(sample);
    setStories((prev) => [sample, ...prev]);
    setActiveStoryId(sample.id);
    showToast('Added sample project "The Monsoon Letter".');
  }, [showToast]);

  if (!isLoaded) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--bg-page)',
          color: 'var(--text-secondary)',
          fontFamily: 'var(--font-ui)'
        }}
      >
        Loading My Director Studio...
      </div>
    );
  }

  const showSidebar = !(currentView === 'editor' && isFocusMode);

  return (
    <div className="mds-shell">
      {showSidebar && (
        <Sidebar
          activeNav={currentView}
          onNavigate={handleNavigate}
          storyCount={stories.length}
          characterCount={totalCharactersCount}
          activeStory={activeStory}
          onResumeStory={() => activeStory && handleOpenStory(activeStory.id)}
          isOpen={mobileNavOpen}
          onClose={() => setMobileNavOpen(false)}
        />
      )}

      <main className="mds-main">
        {/* Mobile Header */}
        {showSidebar && (
          <div className="mds-mobile-bar no-print">
            <button
              type="button"
              className="mds-btn mds-btn-ghost mds-btn-sm"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
              <span>Menu</span>
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700 }}>
              <Clapperboard size={17} color="#0284C7" />
              <span>My Director Studio</span>
            </div>
            <button
              type="button"
              className="mds-btn mds-btn-primary mds-btn-sm"
              onClick={() => handleNavigate('new-story')}
            >
              New
            </button>
          </div>
        )}

        {(currentView === 'dashboard' ||
          currentView === 'stories' ||
          currentView === 'recent') && (
          <DashboardView
            mode={currentView}
            stories={stories}
            defaultTargetWords={settings.defaultTargetWords}
            onCreateNew={() => handleNavigate('new-story')}
            onOpenStory={(id) => handleOpenStory(id)}
            onEditMetadata={(storyObj) => setEditingMetadataStory(storyObj)}
            onDuplicateStory={handleDuplicateStory}
            onDeleteStory={(storyObj) => setDeleteStoryTarget(storyObj)}
          />
        )}

        {currentView === 'new-story' && (
          <div className="mds-page" style={{ maxWidth: 780 }}>
            <div className="mds-page-header">
              <div>
                <h1 className="mds-page-title">Create New Story</h1>
                <p className="mds-page-subtitle">
                  Set up your film project details and enter the writing studio.
                </p>
              </div>
            </div>
            <div className="mds-panel">
              <StoryForm
                mode="create"
                defaultTargetWords={settings.defaultTargetWords}
                onSubmit={handleCreateStory}
                onCancel={() => handleNavigate('dashboard')}
              />
            </div>
          </div>
        )}

        {currentView === 'characters' && (
          <CharactersManager
            mode="global"
            stories={stories}
            onAddCharacterToStory={handleAddCharacterToStory}
            onUpdateCharacterInStory={handleUpdateCharacterInStory}
            onDeleteCharacterInStory={handleDeleteCharacterInStory}
            onOpenStory={handleOpenStory}
          />
        )}

        {currentView === 'settings' && (
          <SettingsView
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            storageEngine={storageEngine}
            storyCount={stories.length}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onLoadSampleStory={handleLoadSampleStory}
          />
        )}

        {currentView === 'editor' && activeStory && (
          <StoryEditorView
            key={activeStory.id}
            story={activeStory}
            settings={settings}
            saveStatus={saveStatus}
            lastSavedAt={lastSavedAt}
            isFocusMode={isFocusMode}
            onToggleFocusMode={() => setIsFocusMode((prev) => !prev)}
            onBackToDashboard={() => handleNavigate('dashboard')}
            onUpdateStory={handleUpdateActiveStory}
            onManualSave={handleManualSave}
            onEditMetadata={() => setEditingMetadataStory(activeStory)}
            onShowToast={showToast}
          />
        )}
      </main>

      {/* Edit Story Metadata Modal */}
      {editingMetadataStory && (
        <div
          className="mds-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-story-meta-title"
        >
          <div className="mds-modal" style={{ maxWidth: 660 }}>
            <div className="mds-modal-header">
              <h2 id="edit-story-meta-title" className="mds-modal-title">
                Edit Story Details
              </h2>
              <button
                type="button"
                className="mds-icon-btn"
                onClick={() => setEditingMetadataStory(null)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mds-modal-body">
              <StoryForm
                mode="edit"
                initialData={editingMetadataStory}
                defaultTargetWords={settings.defaultTargetWords}
                onSubmit={handleSaveMetadata}
                onCancel={() => setEditingMetadataStory(null)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Delete Story Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deleteStoryTarget)}
        title={`Delete "${deleteStoryTarget?.title || 'Story'}"?`}
        message="This permanently removes the story document, all scenes, characters, and dialogue lines from your local studio storage."
        confirmLabel="Delete Story"
        onConfirm={confirmDeleteStory}
        onCancel={() => setDeleteStoryTarget(null)}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="mds-toast no-print" role="status" aria-live="polite">
          <CheckCircle2 size={16} color="#38BDF8" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
