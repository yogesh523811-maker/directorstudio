import React from 'react';
import {
  Clock,
  Clapperboard,
  FilePlus2,
  FolderOpen,
  LayoutDashboard,
  Settings,
  Users,
  X
} from 'lucide-react';

export default function Sidebar({
  activeNav,
  onNavigate,
  storyCount,
  characterCount,
  activeStory,
  onResumeStory,
  isOpen,
  onClose
}) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'stories', label: 'My Stories', icon: FolderOpen, badge: storyCount },
    { id: 'new-story', label: 'New Story', icon: FilePlus2 },
    { id: 'characters', label: 'Characters', icon: Users, badge: characterCount },
    { id: 'recent', label: 'Recently Edited', icon: Clock },
    { id: 'settings', label: 'Settings', icon: Settings }
  ];

  return (
    <>
      <div
        className={`mds-sidebar-backdrop ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`mds-sidebar ${isOpen ? 'open' : ''}`} aria-label="Primary Navigation">
        <div className="mds-sidebar-header">
          <button
            type="button"
            className="mds-brand"
            onClick={() => {
              onNavigate('dashboard');
              onClose();
            }}
          >
            <div className="mds-brand-mark">
              <Clapperboard size={18} />
            </div>
            <div>
              <div className="mds-brand-title">My Director Studio</div>
              <span className="mds-brand-sub">Story &amp; Script Workspace</span>
            </div>
          </button>
          <button
            type="button"
            className="mds-icon-btn no-print"
            onClick={onClose}
            aria-label="Close navigation"
            style={{ display: isOpen ? 'inline-flex' : 'none' }}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="mds-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`mds-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => {
                  onNavigate(item.id);
                  onClose();
                }}
              >
                <span className="mds-nav-left">
                  <Icon size={17} className="mds-nav-icon" />
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === 'number' && (
                  <span className="mds-nav-badge">{item.badge}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mds-sidebar-footer">
          {activeStory && (
            <div className="mds-active-story-pill">
              <div className="mds-active-story-label">Active Story</div>
              <div className="mds-active-story-name" title={activeStory.title}>
                {activeStory.title || 'Untitled Story'}
              </div>
              <button
                type="button"
                className="mds-btn mds-btn-secondary mds-btn-sm"
                style={{ width: '100%' }}
                onClick={() => {
                  onResumeStory();
                  onClose();
                }}
              >
                Open in Editor
              </button>
            </div>
          )}
          <div>Saved locally in browser storage</div>
        </div>
      </aside>
    </>
  );
}
