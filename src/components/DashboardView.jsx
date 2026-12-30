import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Copy,
  Edit3,
  FilePlus2,
  Film,
  Search,
  Trash2
} from 'lucide-react';
import {
  formatDate,
  formatRelativeTime,
  GENRES,
  getStoryStats,
  STORY_TYPES
} from '../utils/storyUtils';

export default function DashboardView({
  mode = 'dashboard', // 'dashboard' | 'stories' | 'recent'
  stories,
  defaultTargetWords,
  onCreateNew,
  onOpenStory,
  onEditMetadata,
  onDuplicateStory,
  onDeleteStory
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [genreFilter, setGenreFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [sortBy, setSortBy] = useState('recent');

  const studioTotals = useMemo(() => {
    let totalWords = 0;
    let totalScenes = 0;
    let totalCharacters = 0;
    for (const s of stories) {
      const stats = getStoryStats(s, defaultTargetWords);
      totalWords += stats.totalWords;
      totalScenes += stats.sceneCount;
      totalCharacters += stats.characterCount;
    }
    return {
      totalStories: stories.length,
      totalWords,
      totalScenes,
      totalCharacters
    };
  }, [stories, defaultTargetWords]);

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = stories.filter((story) => {
      if (genreFilter !== 'All' && story.genre !== genreFilter) return false;
      if (typeFilter !== 'All' && story.storyType !== typeFilter) return false;
      if (!q) return true;
      return (
        (story.title || '').toLowerCase().includes(q) ||
        (story.genre || '').toLowerCase().includes(q) ||
        (story.directorName || '').toLowerCase().includes(q) ||
        (story.description || '').toLowerCase().includes(q) ||
        (story.language || '').toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    if (mode === 'recent' || sortBy === 'recent') {
      sorted.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
    } else if (sortBy === 'title') {
      sorted.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    } else if (sortBy === 'progress') {
      sorted.sort(
        (a, b) =>
          getStoryStats(b, defaultTargetWords).progressPercent -
          getStoryStats(a, defaultTargetWords).progressPercent
      );
    }
    return sorted;
  }, [stories, searchQuery, genreFilter, typeFilter, sortBy, mode, defaultTargetWords]);

  const headingTitle =
    mode === 'dashboard'
      ? 'Welcome to Your Writing Studio'
      : mode === 'recent'
        ? 'Recently Edited Stories'
        : 'My Stories';

  const headingSubtitle =
    mode === 'dashboard'
      ? 'Organize your film concepts, write full treatments, manage scenes, and craft screenplay dialogue.'
      : mode === 'recent'
        ? 'Pick up right where you left off across your latest manuscripts and scripts.'
        : 'Browse, filter, duplicate, and manage all your film writing projects.';

  return (
    <div className="mds-page">
      <div className="mds-page-header">
        <div>
          <h1 className="mds-page-title">{headingTitle}</h1>
          <p className="mds-page-subtitle">{headingSubtitle}</p>
        </div>
        <button type="button" className="mds-btn mds-btn-primary" onClick={onCreateNew}>
          <FilePlus2 size={17} />
          <span>Create New Story</span>
        </button>
      </div>

      {mode === 'dashboard' && (
        <div className="mds-summary-strip">
          <div className="mds-stat-box">
            <div className="mds-stat-label">Total Stories</div>
            <div className="mds-stat-value">{studioTotals.totalStories}</div>
          </div>
          <div className="mds-stat-box">
            <div className="mds-stat-label">Words Written</div>
            <div className="mds-stat-value">{studioTotals.totalWords.toLocaleString()}</div>
          </div>
          <div className="mds-stat-box">
            <div className="mds-stat-label">Total Scenes</div>
            <div className="mds-stat-value">{studioTotals.totalScenes}</div>
          </div>
          <div className="mds-stat-box">
            <div className="mds-stat-label">Cast Characters</div>
            <div className="mds-stat-value">{studioTotals.totalCharacters}</div>
          </div>
        </div>
      )}

      <div className="mds-filter-bar">
        <div className="mds-search-wrap">
          <Search size={16} className="mds-search-icon" />
          <input
            type="search"
            className="mds-input"
            placeholder="Search by movie title, genre, director, language, or synopsis..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search stories"
          />
        </div>

        <select
          className="mds-select mds-select-inline"
          value={genreFilter}
          onChange={(e) => setGenreFilter(e.target.value)}
          aria-label="Filter by genre"
        >
          <option value="All">All Genres</option>
          {GENRES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>

        <select
          className="mds-select mds-select-inline"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label="Filter by story type"
        >
          <option value="All">All Story Types</option>
          {STORY_TYPES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        {mode !== 'recent' && (
          <select
            className="mds-select mds-select-inline"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort stories"
          >
            <option value="recent">Sort: Last Edited</option>
            <option value="title">Sort: Title (A–Z)</option>
            <option value="progress">Sort: Progress</option>
          </select>
        )}
      </div>

      {filteredStories.length === 0 ? (
        <div className="mds-empty">
          <Film size={28} color="#0284C7" />
          <h3>{stories.length === 0 ? 'No stories created yet' : 'No matching stories found'}</h3>
          <p>
            {stories.length === 0
              ? 'Start your first screenplay, film treatment, or short film project in My Director Studio.'
              : 'Try adjusting your search query or clearing the genre/type filters.'}
          </p>
          {stories.length === 0 ? (
            <button type="button" className="mds-btn mds-btn-primary" onClick={onCreateNew}>
              <FilePlus2 size={16} />
              <span>Create New Story</span>
            </button>
          ) : (
            <button
              type="button"
              className="mds-btn mds-btn-outline"
              onClick={() => {
                setSearchQuery('');
                setGenreFilter('All');
                setTypeFilter('All');
              }}
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="mds-stories-grid">
          {filteredStories.map((story) => {
            const stats = getStoryStats(story, defaultTargetWords);
            return (
              <article key={story.id} className="mds-story-card">
                <div className="mds-story-card-top">
                  <div>
                    <h2
                      className="mds-story-title"
                      onClick={() => onOpenStory(story.id)}
                      title="Open in Story Editor"
                    >
                      {story.title || 'Untitled Story'}
                    </h2>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                      Dir. {story.directorName || 'Unspecified'} &bull; {story.language || 'English'}
                    </div>
                  </div>
                </div>

                <div className="mds-badge-row">
                  <span className="mds-badge">{story.genre || 'Drama'}</span>
                  <span className="mds-badge mds-badge-neutral">
                    {story.storyType || 'Feature Film'}
                  </span>
                  <span className="mds-badge mds-badge-neutral">
                    {stats.sceneCount} {stats.sceneCount === 1 ? 'Scene' : 'Scenes'}
                  </span>
                </div>

                <p className="mds-story-desc">
                  {story.description || 'No description added yet. Open the project to begin writing.'}
                </p>

                <div className="mds-progress-wrap">
                  <div className="mds-progress-meta">
                    <span>
                      Writing Progress: <strong>{stats.progressPercent}%</strong>
                    </span>
                    <span>
                      {stats.totalWords.toLocaleString()} / {stats.targetWords.toLocaleString()} words
                    </span>
                  </div>
                  <div className="mds-progress-track">
                    <div
                      className="mds-progress-fill"
                      style={{ width: `${stats.progressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="mds-story-card-footer">
                  <span className="mds-story-date" title={formatDate(story.updatedAt)}>
                    Edited {formatRelativeTime(story.updatedAt) || formatDate(story.updatedAt)}
                  </span>

                  <div className="mds-story-actions">
                    <button
                      type="button"
                      className="mds-btn mds-btn-secondary mds-btn-sm"
                      onClick={() => onOpenStory(story.id)}
                      title="Open story in editor"
                    >
                      <BookOpen size={14} />
                      <span>Open</span>
                    </button>
                    <button
                      type="button"
                      className="mds-icon-btn"
                      onClick={() => onEditMetadata(story)}
                      title="Edit story details"
                      aria-label={`Edit details for ${story.title}`}
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      type="button"
                      className="mds-icon-btn"
                      onClick={() => onDuplicateStory(story.id)}
                      title="Duplicate story"
                      aria-label={`Duplicate ${story.title}`}
                    >
                      <Copy size={15} />
                    </button>
                    <button
                      type="button"
                      className="mds-icon-btn danger"
                      onClick={() => onDeleteStory(story)}
                      title="Delete story"
                      aria-label={`Delete ${story.title}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
