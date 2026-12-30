import React, { useState } from 'react';
import { GENRES, LANGUAGES, STORY_TYPES } from '../utils/storyUtils';

export default function StoryForm({
  mode = 'create',
  initialData = null,
  defaultTargetWords = 3000,
  onSubmit,
  onCancel
}) {
  const [title, setTitle] = useState(initialData?.title || '');
  const [genre, setGenre] = useState(initialData?.genre || 'Drama');
  const [language, setLanguage] = useState(initialData?.language || 'English');
  const [storyType, setStoryType] = useState(initialData?.storyType || 'Feature Film');
  const [directorName, setDirectorName] = useState(initialData?.directorName || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [targetWordCount, setTargetWordCount] = useState(
    initialData?.targetWordCount || defaultTargetWords
  );
  const [error, setError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a Movie Title.');
      return;
    }

    setError('');
    onSubmit({
      title: title.trim(),
      genre,
      language,
      storyType,
      directorName: directorName.trim() || 'Director Studio',
      description: description.trim(),
      targetWordCount: Math.max(250, Number(targetWordCount) || defaultTargetWords)
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      {error && (
        <div
          style={{
            backgroundColor: 'var(--danger-bg)',
            border: '1px solid var(--danger-border)',
            color: 'var(--danger)',
            padding: '10px 12px',
            borderRadius: 7,
            fontSize: 13,
            marginBottom: 16
          }}
        >
          {error}
        </div>
      )}

      <div className="mds-form-grid">
        <div className="mds-form-group full">
          <label className="mds-label" htmlFor="story-movie-title">
            Movie Title *
          </label>
          <input
            id="story-movie-title"
            type="text"
            className="mds-input"
            placeholder="e.g., Echoes of the Coastal Line"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
            required
          />
        </div>

        <div className="mds-form-group">
          <label className="mds-label" htmlFor="story-genre">
            Genre
          </label>
          <select
            id="story-genre"
            className="mds-select"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
          >
            {GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div className="mds-form-group">
          <label className="mds-label" htmlFor="story-language">
            Language
          </label>
          <select
            id="story-language"
            className="mds-select"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            {LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </div>

        <div className="mds-form-group">
          <label className="mds-label" htmlFor="story-type">
            Story Type
          </label>
          <select
            id="story-type"
            className="mds-select"
            value={storyType}
            onChange={(e) => setStoryType(e.target.value)}
          >
            {STORY_TYPES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="mds-form-group">
          <label className="mds-label" htmlFor="story-director">
            Director Name
          </label>
          <input
            id="story-director"
            type="text"
            className="mds-input"
            placeholder="e.g., Manoj Prabhu"
            value={directorName}
            onChange={(e) => setDirectorName(e.target.value)}
          />
        </div>

        <div className="mds-form-group full">
          <label className="mds-label" htmlFor="story-description">
            Short Description
          </label>
          <textarea
            id="story-description"
            className="mds-textarea"
            rows={4}
            placeholder="Write a concise logline, premise, or director's vision for this film..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="mds-form-group">
          <label className="mds-label" htmlFor="story-target-words">
            Target Word Goal (for Progress Tracking)
          </label>
          <input
            id="story-target-words"
            type="number"
            min={250}
            step={250}
            className="mds-input"
            value={targetWordCount}
            onChange={(e) => setTargetWordCount(e.target.value)}
          />
          <span className="mds-help">Used to calculate completion progress on the dashboard.</span>
        </div>
      </div>

      <div className="mds-form-actions">
        {onCancel && (
          <button type="button" className="mds-btn mds-btn-outline" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="mds-btn mds-btn-primary">
          {mode === 'edit' ? 'Save Story Details' : 'Create Story'}
        </button>
      </div>
    </form>
  );
}
