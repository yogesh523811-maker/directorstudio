import React, { useRef } from 'react';
import { Download, RotateCcw, Sun, Upload } from 'lucide-react';
import { DEFAULT_SETTINGS } from '../storage/studioStorage';
import { FONT_SIZES, WRITING_FONTS } from '../utils/storyUtils';

export default function SettingsView({
  settings,
  onUpdateSettings,
  storageEngine,
  storyCount,
  onExportBackup,
  onImportBackup,
  onLoadSampleStory
}) {
  const fileInputRef = useRef(null);

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onImportBackup(String(reader.result || ''));
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  return (
    <div className="mds-page" style={{ maxWidth: 860 }}>
      <div className="mds-page-header">
        <div>
          <h1 className="mds-page-title">Studio Settings</h1>
          <p className="mds-page-subtitle">
            Customize your default writing typography, light workspace appearance, and auto-save behavior.
          </p>
        </div>
        <button
          type="button"
          className="mds-btn mds-btn-outline"
          onClick={() => onUpdateSettings({ ...DEFAULT_SETTINGS })}
        >
          <RotateCcw size={15} />
          <span>Reset Preferences</span>
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* Appearance / Light Mode */}
        <section className="mds-panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <Sun size={18} color="#0284C7" />
            <h2 style={{ margin: 0, fontSize: 16 }}>Light Mode Appearance</h2>
          </div>

          <div className="mds-form-grid">
            <div className="mds-form-group">
              <label className="mds-label" htmlFor="setting-theme-mode">
                Workspace Lighting
              </label>
              <select
                id="setting-theme-mode"
                className="mds-select"
                value={settings.themeMode}
                onChange={(e) => onUpdateSettings({ ...settings, themeMode: e.target.value })}
              >
                <option value="light">Crisp Studio White (Default Light Mode)</option>
                <option value="soft-paper">Soft Paper Light</option>
              </select>
              <span className="mds-help">
                Designed around clean white pages, sky-blue accents, and dark navy typography.
              </span>
            </div>

            <div className="mds-form-group">
              <label className="mds-label" htmlFor="setting-default-goal">
                Default Target Word Count (Per Story)
              </label>
              <input
                id="setting-default-goal"
                type="number"
                min={250}
                step={250}
                className="mds-input"
                value={settings.defaultTargetWords}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    defaultTargetWords: Math.max(250, Number(e.target.value) || 3000)
                  })
                }
              />
              <span className="mds-help">
                Used as the baseline target when creating new stories.
              </span>
            </div>
          </div>
        </section>

        {/* Writing Font & Size */}
        <section className="mds-panel">
          <h2 style={{ margin: '0 0 14px', fontSize: 16 }}>Writing Font &amp; Typography</h2>

          <div className="mds-form-grid">
            <div className="mds-form-group">
              <label className="mds-label" htmlFor="setting-writing-font">
                Default Writing Font
              </label>
              <select
                id="setting-writing-font"
                className="mds-select"
                value={settings.writingFont}
                onChange={(e) => onUpdateSettings({ ...settings, writingFont: e.target.value })}
              >
                {WRITING_FONTS.map((font) => (
                  <option key={font.id} value={font.value}>
                    {font.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="mds-form-group">
              <label className="mds-label" htmlFor="setting-font-size">
                Default Font Size
              </label>
              <select
                id="setting-font-size"
                className="mds-select"
                value={settings.fontSize}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, fontSize: Number(e.target.value) || 12 })
                }
              >
                {FONT_SIZES.map((sz) => (
                  <option key={sz} value={sz}>
                    {sz} pt
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div
            style={{
              marginTop: 16,
              padding: '14px 18px',
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--sky-border)',
              borderRadius: 7,
              fontFamily: settings.writingFont,
              fontSize: `${settings.fontSize}pt`,
              lineHeight: 1.6
            }}
          >
            INT. DIRECTOR STUDIO - DAY — Preview of your default writing font and size.
          </div>
        </section>

        {/* Auto-Save Settings */}
        <section className="mds-panel">
          <h2 style={{ margin: '0 0 14px', fontSize: 16 }}>Auto-Save Preferences</h2>

          <div className="mds-form-grid">
            <div className="mds-form-group">
              <label className="mds-label" htmlFor="setting-autosave-toggle">
                Automatic Saving While Typing
              </label>
              <select
                id="setting-autosave-toggle"
                className="mds-select"
                value={settings.autoSaveEnabled ? 'enabled' : 'disabled'}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    autoSaveEnabled: e.target.value === 'enabled'
                  })
                }
              >
                <option value="enabled">Enabled (Recommended)</option>
                <option value="disabled">Manual Save Only</option>
              </select>
              <span className="mds-help">
                When disabled, use the Save button or Ctrl+S inside the editor.
              </span>
            </div>

            <div className="mds-form-group">
              <label className="mds-label" htmlFor="setting-autosave-interval">
                Auto-Save Delay
              </label>
              <select
                id="setting-autosave-interval"
                className="mds-select"
                disabled={!settings.autoSaveEnabled}
                value={settings.autoSaveIntervalMs}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    autoSaveIntervalMs: Number(e.target.value) || 1500
                  })
                }
              >
                <option value={800}>Fast (0.8 seconds after pause)</option>
                <option value={1500}>Balanced (1.5 seconds after pause)</option>
                <option value={3000}>Relaxed (3 seconds after pause)</option>
                <option value={5000}>Every 5 seconds</option>
              </select>
            </div>
          </div>
        </section>

        {/* Storage & Backup */}
        <section className="mds-panel">
          <h2 style={{ margin: '0 0 8px', fontSize: 16 }}>Local Storage &amp; Studio Backup</h2>
          <p className="mds-help" style={{ margin: '0 0 16px', fontSize: 13 }}>
            Active persistence engine: <strong>{storageEngine}</strong> &bull; Currently storing{' '}
            <strong>{storyCount}</strong> {storyCount === 1 ? 'story' : 'stories'}. Your stories
            remain available across browser refreshes and restarts.
          </p>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="mds-btn mds-btn-secondary" onClick={onExportBackup}>
              <Download size={15} />
              <span>Download Full Studio Backup (.json)</span>
            </button>

            <button
              type="button"
              className="mds-btn mds-btn-outline"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={15} />
              <span>Import Backup (.json)</span>
            </button>

            <button
              type="button"
              className="mds-btn mds-btn-outline"
              onClick={onLoadSampleStory}
            >
              <span>Add Sample Film Project</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
