import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Clock,
  Edit3,
  FileDown,
  FileText,
  Film,
  Maximize2,
  MessageSquareText,
  Minimize2,
  Printer,
  Save,
  Users
} from 'lucide-react';
import RichTextEditor from './RichTextEditor';
import ScenesManager from './ScenesManager';
import DialogueStudio from './DialogueStudio';
import CharactersManager from './CharactersManager';
import PrintPreviewModal from './PrintPreviewModal';
import ConfirmModal from './ConfirmModal';
import {
  countCharacters,
  countWords,
  getStoryStats,
  stripHtml,
  WRITING_FONTS
} from '../utils/storyUtils';
import {
  exportStoryAsDocx,
  exportStoryAsPdf,
  exportStoryAsTxt
} from '../utils/exportUtils';

export default function StoryEditorView({
  story,
  settings,
  saveStatus, // 'saved' | 'saving' | 'unsaved'
  lastSavedAt,
  isFocusMode,
  onToggleFocusMode,
  onBackToDashboard,
  onUpdateStory,
  onManualSave,
  onEditMetadata,
  onShowToast
}) {
  const [activeTab, setActiveTab] = useState(story.lastEditedSection || 'document');
  const [dialogueSceneId, setDialogueSceneId] = useState(story.scenes?.[0]?.id || null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [deleteSceneTarget, setDeleteSceneTarget] = useState(null); // { scene, number }
  const exportMenuRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setExportMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Ctrl+S / Cmd+S manual save shortcut
  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        onManualSave();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onManualSave]);

  const stats = getStoryStats(story, settings.defaultTargetWords);
  const docPlain = stripHtml(story.documentHtml || '');
  const docWordCount = countWords(docPlain);
  const docCharCount = countCharacters(docPlain, true);
  const docCharNoSpaces = countCharacters(docPlain, false);
  const estimatedPages = Math.max(1, Math.ceil(stats.totalWords / 250));

  const effectiveFont = story.documentFont || settings.writingFont || WRITING_FONTS[0].value;
  const effectiveSize = story.documentFontSize || settings.fontSize || 12;

  function handleTabChange(tabId) {
    setActiveTab(tabId);
    onUpdateStory({ lastEditedSection: tabId }, { silentTimestamp: true });
  }

  function handleOpenSceneDialogue(sceneId) {
    setDialogueSceneId(sceneId);
    handleTabChange('dialogue');
  }

  function confirmDeleteScene() {
    if (!deleteSceneTarget) return;
    const nextScenes = (story.scenes || []).filter(
      (s) => s.id !== deleteSceneTarget.scene.id
    );
    onUpdateStory({ scenes: nextScenes });
    setDeleteSceneTarget(null);
    onShowToast(`Scene ${deleteSceneTarget.number} deleted.`);
  }

  async function handleExport(type) {
    setExportMenuOpen(false);
    await onManualSave();
    try {
      if (type === 'pdf') {
        await exportStoryAsPdf(story);
        onShowToast('Exported story as PDF.');
      } else if (type === 'docx') {
        await exportStoryAsDocx(story);
        onShowToast('Exported story as Word (.docx).');
      } else if (type === 'txt') {
        exportStoryAsTxt(story);
        onShowToast('Exported story as plain text (.txt).');
      } else if (type === 'print') {
        setPrintModalOpen(true);
      }
    } catch (err) {
      onShowToast(`Export failed: ${err?.message || 'Unexpected error'}`);
    }
  }

  const formattedSaveTime = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : '';

  return (
    <div className="mds-editor-shell">
      {/* Top Document Bar */}
      <header className="mds-editor-topbar no-print">
        <div className="mds-editor-title-area">
          <button
            type="button"
            className="mds-btn mds-btn-ghost mds-btn-sm"
            onClick={onBackToDashboard}
            title="Return to Dashboard"
          >
            <ArrowLeft size={16} />
            <span>Studio</span>
          </button>

          <input
            type="text"
            className="mds-inline-title-input"
            value={story.title}
            onChange={(e) => onUpdateStory({ title: e.target.value })}
            placeholder="Untitled Movie Story"
            aria-label="Editable Movie Title"
          />

          <button
            type="button"
            className="mds-icon-btn"
            onClick={onEditMetadata}
            title="Edit story details (genre, language, director, synopsis)"
            aria-label="Edit story metadata"
          >
            <Edit3 size={15} />
          </button>
        </div>

        <div className="mds-editor-topbar-actions">
          <span
            className={`mds-save-indicator ${saveStatus === 'saved' ? 'saved' : ''}`}
            title={formattedSaveTime ? `Last saved at ${formattedSaveTime}` : ''}
          >
            {saveStatus === 'saved' ? (
              <>
                <CheckCircle2 size={13} />
                <span>Saved{formattedSaveTime ? ` • ${formattedSaveTime}` : ''}</span>
              </>
            ) : saveStatus === 'saving' ? (
              <>
                <Clock size={13} />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Clock size={13} />
                <span>Unsaved edits</span>
              </>
            )}
          </span>

          <button
            type="button"
            className="mds-btn mds-btn-secondary mds-btn-sm"
            onClick={onManualSave}
            title="Save now (Ctrl+S)"
          >
            <Save size={14} />
            <span>Save</span>
          </button>

          <button
            type="button"
            className="mds-btn mds-btn-outline mds-btn-sm"
            onClick={onToggleFocusMode}
            title={isFocusMode ? 'Show navigation sidebar' : 'Hide sidebar for distraction-free writing'}
          >
            {isFocusMode ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            <span>{isFocusMode ? 'Exit Focus' : 'Focus Mode'}</span>
          </button>

          <div className="mds-dropdown-wrap" ref={exportMenuRef}>
            <button
              type="button"
              className="mds-btn mds-btn-primary mds-btn-sm"
              onClick={() => setExportMenuOpen((prev) => !prev)}
              aria-expanded={exportMenuOpen}
            >
              <FileDown size={14} />
              <span>Export</span>
              <ChevronDown size={14} />
            </button>

            {exportMenuOpen && (
              <div className="mds-dropdown-menu" role="menu">
                <button
                  type="button"
                  className="mds-dropdown-item"
                  onClick={() => handleExport('pdf')}
                >
                  <FileDown size={15} color="#0284C7" />
                  <span>Export as PDF (.pdf)</span>
                </button>
                <button
                  type="button"
                  className="mds-dropdown-item"
                  onClick={() => handleExport('docx')}
                >
                  <FileDown size={15} color="#0284C7" />
                  <span>Export as Word (.docx)</span>
                </button>
                <button
                  type="button"
                  className="mds-dropdown-item"
                  onClick={() => handleExport('txt')}
                >
                  <FileText size={15} color="#0284C7" />
                  <span>Export as Text (.txt)</span>
                </button>
                <button
                  type="button"
                  className="mds-dropdown-item"
                  onClick={() => handleExport('print')}
                >
                  <Printer size={15} color="#0284C7" />
                  <span>Print Screenplay Layout...</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Studio Workspace Tabs */}
      <div className="mds-editor-tabs-bar no-print">
        <div className="mds-tabs" role="tablist" aria-label="Story Workspace Sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'document'}
            className={`mds-tab ${activeTab === 'document' ? 'active' : ''}`}
            onClick={() => handleTabChange('document')}
          >
            <FileText size={15} />
            <span>Story Document</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'scenes'}
            className={`mds-tab ${activeTab === 'scenes' ? 'active' : ''}`}
            onClick={() => handleTabChange('scenes')}
          >
            <Film size={15} />
            <span>Scenes</span>
            <span className="mds-tab-count">{stats.sceneCount}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'dialogue'}
            className={`mds-tab ${activeTab === 'dialogue' ? 'active' : ''}`}
            onClick={() => handleTabChange('dialogue')}
          >
            <MessageSquareText size={15} />
            <span>Dialogue</span>
            <span className="mds-tab-count">{stats.dialogueCount}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'characters'}
            className={`mds-tab ${activeTab === 'characters' ? 'active' : ''}`}
            onClick={() => handleTabChange('characters')}
          >
            <Users size={15} />
            <span>Characters</span>
            <span className="mds-tab-count">{stats.characterCount}</span>
          </button>
        </div>

        <button
          type="button"
          className="mds-btn mds-btn-ghost mds-btn-sm"
          onClick={() => setPrintModalOpen(true)}
        >
          <Printer size={14} />
          <span>Print Preview</span>
        </button>
      </div>

      {/* Active Workspace Section */}
      {activeTab === 'document' && (
        <RichTextEditor
          documentKey={`story-doc-${story.id}`}
          value={story.documentHtml || ''}
          onChange={(html) => onUpdateStory({ documentHtml: html })}
          fontFamily={effectiveFont}
          fontSize={effectiveSize}
          onFontFamilyChange={(font) => onUpdateStory({ documentFont: font })}
          onFontSizeChange={(sz) => onUpdateStory({ documentFontSize: sz })}
          placeholder="Start writing your treatment, synopsis, or full film story here..."
          headerContent={
            <div className="mds-doc-meta-header">
              <div className="mds-doc-meta-kicker">
                {story.storyType || 'Feature Film'} &bull; {story.genre || 'Drama'} &bull;{' '}
                {story.language || 'English'}
              </div>
              <h1 className="mds-doc-meta-title">{story.title || 'Untitled Story'}</h1>
              <div className="mds-doc-meta-sub">
                Directed by {story.directorName || 'Director Studio'}
                {story.description ? ` — ${story.description}` : ''}
              </div>
            </div>
          }
        />
      )}

      {activeTab === 'scenes' && (
        <ScenesManager
          story={story}
          writingFont={effectiveFont}
          fontSize={effectiveSize}
          onUpdateStory={onUpdateStory}
          onRequestDeleteScene={(scene, number) =>
            setDeleteSceneTarget({ scene, number })
          }
          onOpenSceneDialogue={handleOpenSceneDialogue}
        />
      )}

      {activeTab === 'dialogue' && (
        <DialogueStudio
          story={story}
          initialSceneId={dialogueSceneId}
          onUpdateStory={onUpdateStory}
          onGoToScenes={() => handleTabChange('scenes')}
        />
      )}

      {activeTab === 'characters' && (
        <CharactersManager
          mode="story"
          story={story}
          onUpdateStoryCharacters={(nextChars, updatedChar) => {
            if (updatedChar) {
              const syncedScenes = (story.scenes || []).map((sc) => ({
                ...sc,
                dialogues: (sc.dialogues || []).map((d) =>
                  d.characterId === updatedChar.id
                    ? { ...d, characterName: updatedChar.name }
                    : d
                )
              }));
              onUpdateStory({ characters: nextChars, scenes: syncedScenes });
            } else {
              onUpdateStory({ characters: nextChars });
            }
          }}
        />
      )}

      {/* MS Word Style Bottom Status Bar */}
      <footer className="mds-statusbar no-print">
        <div className="mds-statusbar-group">
          {activeTab === 'document' ? (
            <>
              <span>
                Document Words: <strong>{docWordCount.toLocaleString()}</strong>
              </span>
              <span>
                Characters: <strong>{docCharCount.toLocaleString()}</strong> (
                {docCharNoSpaces.toLocaleString()} without spaces)
              </span>
            </>
          ) : (
            <span>
              Total Story Words: <strong>{stats.totalWords.toLocaleString()}</strong> &bull;
              Characters: <strong>{stats.totalChars.toLocaleString()}</strong>
            </span>
          )}
          <span>
            Est. Script Pages: <strong>~{estimatedPages}</strong>
          </span>
        </div>

        <div className="mds-statusbar-group">
          <span>
            Progress: <strong>{stats.progressPercent}%</strong> ({stats.totalWords.toLocaleString()} /{' '}
            {stats.targetWords.toLocaleString()} words)
          </span>
          <span>
            Auto-save: <strong>{settings.autoSaveEnabled ? 'On' : 'Manual'}</strong>
          </span>
        </div>
      </footer>

      <ConfirmModal
        isOpen={Boolean(deleteSceneTarget)}
        title={`Delete Scene ${deleteSceneTarget?.number || ''}?`}
        message="This will permanently remove the scene heading, action description, and all dialogue lines inside this scene. Remaining scenes will be automatically renumbered."
        confirmLabel="Delete Scene"
        onConfirm={confirmDeleteScene}
        onCancel={() => setDeleteSceneTarget(null)}
      />

      <PrintPreviewModal
        isOpen={printModalOpen}
        story={story}
        onClose={() => setPrintModalOpen(false)}
        onExportPdf={() => handleExport('pdf')}
        onExportDocx={() => handleExport('docx')}
        onExportTxt={() => handleExport('txt')}
      />
    </div>
  );
}
