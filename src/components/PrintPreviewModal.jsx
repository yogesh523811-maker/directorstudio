import React, { useState } from 'react';
import { FileDown, FileText, Printer, X } from 'lucide-react';
import { formatDate, formatSceneHeading, stripHtml } from '../utils/storyUtils';

export default function PrintPreviewModal({
  isOpen,
  story,
  onClose,
  onExportPdf,
  onExportDocx,
  onExportTxt
}) {
  const [includeDocument, setIncludeDocument] = useState(true);
  const [includeScenes, setIncludeScenes] = useState(true);
  const [includeCharacters, setIncludeCharacters] = useState(true);

  if (!isOpen || !story) return null;

  const scenes = Array.isArray(story.scenes) ? story.scenes : [];
  const characters = Array.isArray(story.characters) ? story.characters : [];
  const docHtml = story.documentHtml || '';

  return (
    <div className="mds-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="print-preview-title">
      <div className="mds-modal wide">
        <div className="mds-modal-header no-print">
          <div>
            <h2 id="print-preview-title" className="mds-modal-title">
              Print &amp; Export Screenplay Layout
            </h2>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
              Clean print-ready screenplay formatting for {story.title}
            </div>
          </div>
          <button type="button" className="mds-icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div
          className="no-print"
          style={{
            padding: '10px 20px',
            borderBottom: '1px solid var(--border-light)',
            backgroundColor: 'var(--bg-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 13, flexWrap: 'wrap' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={includeDocument}
                onChange={(e) => setIncludeDocument(e.target.checked)}
              />
              <span>Story Document</span>
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={includeScenes}
                onChange={(e) => setIncludeScenes(e.target.checked)}
              />
              <span>Scenes &amp; Screenplay</span>
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={includeCharacters}
                onChange={(e) => setIncludeCharacters(e.target.checked)}
              />
              <span>Characters</span>
            </label>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="mds-btn mds-btn-outline mds-btn-sm" onClick={onExportTxt}>
              <FileText size={14} />
              <span>TXT</span>
            </button>
            <button type="button" className="mds-btn mds-btn-outline mds-btn-sm" onClick={onExportDocx}>
              <FileDown size={14} />
              <span>DOCX</span>
            </button>
            <button type="button" className="mds-btn mds-btn-secondary mds-btn-sm" onClick={onExportPdf}>
              <FileDown size={14} />
              <span>PDF</span>
            </button>
            <button
              type="button"
              className="mds-btn mds-btn-primary mds-btn-sm"
              onClick={() => window.print()}
            >
              <Printer size={14} />
              <span>Print Layout</span>
            </button>
          </div>
        </div>

        <div className="mds-modal-body" style={{ backgroundColor: 'var(--bg-secondary)' }}>
          <div className="mds-print-document">
            {/* Title Page */}
            <div className="mds-print-title-page">
              <div style={{ fontSize: 11, letterSpacing: '0.1em', color: '#475569', marginBottom: 12 }}>
                {(story.storyType || 'FEATURE FILM').toUpperCase()}
              </div>
              <h1 style={{ fontSize: 28, margin: '0 0 12px', textTransform: 'uppercase' }}>
                {story.title || 'UNTITLED STORY'}
              </h1>
              <div style={{ fontSize: 14, marginBottom: 10 }}>
                Written &amp; Directed by <strong>{story.directorName || 'Director Studio'}</strong>
              </div>
              <div style={{ fontSize: 12.5, color: '#475569', marginBottom: 20 }}>
                {story.genre || 'Drama'} &bull; {story.language || 'English'} &bull; Updated{' '}
                {formatDate(story.updatedAt)}
              </div>
              {story.description && (
                <p
                  style={{
                    maxWidth: '58ch',
                    margin: '0 auto',
                    fontSize: 13,
                    fontStyle: 'italic',
                    color: '#334155',
                    lineHeight: 1.6
                  }}
                >
                  {story.description}
                </p>
              )}
            </div>

            {/* Story Document */}
            {includeDocument && stripHtml(docHtml).length > 0 && (
              <div className="mds-print-section">
                <div className="mds-print-section-heading">Story Document</div>
                <div
                  className="mds-editable"
                  style={{
                    minHeight: 'auto',
                    fontFamily: story.documentFont || 'var(--font-script)',
                    fontSize: `${story.documentFontSize || 12}pt`
                  }}
                  dangerouslySetInnerHTML={{ __html: docHtml }}
                />
              </div>
            )}

            {/* Scenes & Screenplay */}
            {includeScenes && scenes.length > 0 && (
              <div className="mds-print-section">
                <div className="mds-print-section-heading">Scenes &amp; Screenplay</div>
                {scenes.map((scene, idx) => {
                  const actionPlain = stripHtml(scene.descriptionHtml || '');
                  return (
                    <div key={scene.id} className="mds-print-scene" style={{ marginBottom: 28 }}>
                      <div className="mds-sp-slugline">
                        SCENE {idx + 1} — {formatSceneHeading(scene)}
                      </div>
                      {scene.title && (
                        <div style={{ fontSize: 12, fontStyle: 'italic', color: '#475569', marginBottom: 10 }}>
                          [{scene.title}]
                        </div>
                      )}
                      {actionPlain && (
                        <div className="mds-sp-action">
                          {actionPlain.split(/\n+/).map((line, lIdx) => (
                            <p key={lIdx} style={{ margin: '0 0 10px' }}>
                              {line}
                            </p>
                          ))}
                        </div>
                      )}
                      {(scene.dialogues || []).map((d) => (
                        <div key={d.id} className="mds-sp-dialogue-block" style={{ margin: '10px auto 14px', padding: 0 }}>
                          <div className="mds-sp-character">
                            {(d.characterName || 'CHARACTER').toUpperCase()}
                          </div>
                          {d.parenthetical && (
                            <div className="mds-sp-parenthetical">
                              ({d.parenthetical.replace(/^\(|\)$/g, '')})
                            </div>
                          )}
                          <div className="mds-sp-line">{d.text}</div>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Characters */}
            {includeCharacters && characters.length > 0 && (
              <div className="mds-print-section">
                <div className="mds-print-section-heading">Character Profiles</div>
                {characters.map((char) => (
                  <div
                    key={char.id}
                    style={{
                      marginBottom: 16,
                      paddingBottom: 12,
                      borderBottom: '1px solid var(--border-light)',
                      fontFamily: 'var(--font-ui)'
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>
                      {char.name}
                      {char.age ? ` (Age ${char.age})` : ''} — {char.role || 'Character'}
                    </div>
                    {char.personality && (
                      <div style={{ fontSize: 12.5, marginBottom: 2 }}>
                        <strong>Personality:</strong> {char.personality}
                      </div>
                    )}
                    {char.appearance && (
                      <div style={{ fontSize: 12.5, marginBottom: 2 }}>
                        <strong>Appearance:</strong> {char.appearance}
                      </div>
                    )}
                    {char.background && (
                      <div style={{ fontSize: 12.5, marginBottom: 2 }}>
                        <strong>Background:</strong> {char.background}
                      </div>
                    )}
                    {char.relationships && (
                      <div style={{ fontSize: 12.5 }}>
                        <strong>Relationships:</strong> {char.relationships}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
