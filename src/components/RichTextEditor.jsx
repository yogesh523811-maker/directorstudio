import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  List,
  ListOrdered,
  Redo2,
  RemoveFormatting,
  Underline,
  Undo2
} from 'lucide-react';
import { FONT_SIZES, WRITING_FONTS } from '../utils/storyUtils';

const BLOCK_OPTIONS = [
  { label: 'Paragraph', tag: 'p' },
  { label: 'Heading 1', tag: 'h1' },
  { label: 'Heading 2', tag: 'h2' },
  { label: 'Heading 3', tag: 'h3' },
  { label: 'Director Note', tag: 'blockquote' }
];

export default function RichTextEditor({
  documentKey,
  value,
  onChange,
  fontFamily,
  fontSize = 12,
  onFontFamilyChange,
  onFontSizeChange,
  placeholder = 'Begin writing your story here...',
  compact = false,
  headerContent = null
}) {
  const editorRef = useRef(null);
  const historyRef = useRef({ stack: [value || ''], index: 0 });
  const lastSnapshotTimeRef = useRef(0);
  const lastSyncedKeyRef = useRef(null);

  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [toolbarState, setToolbarState] = useState({
    bold: false,
    italic: false,
    underline: false,
    unorderedList: false,
    orderedList: false,
    align: 'left',
    block: 'p'
  });

  const syncHistoryFlags = useCallback(() => {
    const { stack, index } = historyRef.current;
    setCanUndo(index > 0);
    setCanRedo(index < stack.length - 1);
  }, []);

  // Load initial HTML only when switching document/scene key
  useEffect(() => {
    if (lastSyncedKeyRef.current !== documentKey) {
      lastSyncedKeyRef.current = documentKey;
      const initial = value || '';
      if (editorRef.current) {
        editorRef.current.innerHTML = initial;
      }
      historyRef.current = { stack: [initial], index: 0 };
      syncHistoryFlags();
    }
  }, [documentKey, value, syncHistoryFlags]);

  const refreshToolbarState = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const anchor = sel.anchorNode;
    if (!anchor || !el.contains(anchor)) return;

    let currentBlock = 'p';
    let node = anchor.nodeType === Node.ELEMENT_NODE ? anchor : anchor.parentElement;
    while (node && node !== el) {
      const tag = node.tagName?.toLowerCase();
      if (['h1', 'h2', 'h3', 'blockquote', 'p'].includes(tag)) {
        currentBlock = tag;
        break;
      }
      node = node.parentElement;
    }

    let align = 'left';
    try {
      if (document.queryCommandState('justifyCenter')) align = 'center';
      else if (document.queryCommandState('justifyRight')) align = 'right';
      else if (document.queryCommandState('justifyFull')) align = 'justify';
    } catch {
      align = 'left';
    }

    try {
      setToolbarState({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        unorderedList: document.queryCommandState('insertUnorderedList'),
        orderedList: document.queryCommandState('insertOrderedList'),
        align,
        block: currentBlock
      });
    } catch {
      // Ignore browser quirks on collapsed ranges
    }
  }, []);

  useEffect(() => {
    const handler = () => refreshToolbarState();
    document.addEventListener('selectionchange', handler);
    return () => document.removeEventListener('selectionchange', handler);
  }, [refreshToolbarState]);

  const pushSnapshot = useCallback(
    (html, force = false) => {
      const now = Date.now();
      const hist = historyRef.current;
      const current = hist.stack[hist.index];
      if (current === html) return;

      if (!force && now - lastSnapshotTimeRef.current < 350 && hist.stack.length > 1) {
        hist.stack[hist.index] = html;
      } else {
        const nextStack = hist.stack.slice(0, hist.index + 1);
        nextStack.push(html);
        if (nextStack.length > 100) nextStack.shift();
        hist.stack = nextStack;
        hist.index = nextStack.length - 1;
        lastSnapshotTimeRef.current = now;
      }
      syncHistoryFlags();
    },
    [syncHistoryFlags]
  );

  const emitChange = useCallback(
    (forceSnapshot = false) => {
      if (!editorRef.current) return;
      const html = editorRef.current.innerHTML;
      pushSnapshot(html, forceSnapshot);
      onChange(html);
      refreshToolbarState();
    },
    [onChange, pushSnapshot, refreshToolbarState]
  );

  const handleUndo = useCallback(() => {
    const hist = historyRef.current;
    if (hist.index <= 0 || !editorRef.current) return;
    hist.index -= 1;
    const html = hist.stack[hist.index];
    editorRef.current.innerHTML = html;
    onChange(html);
    syncHistoryFlags();
    editorRef.current.focus();
    refreshToolbarState();
  }, [onChange, syncHistoryFlags, refreshToolbarState]);

  const handleRedo = useCallback(() => {
    const hist = historyRef.current;
    if (hist.index >= hist.stack.length - 1 || !editorRef.current) return;
    hist.index += 1;
    const html = hist.stack[hist.index];
    editorRef.current.innerHTML = html;
    onChange(html);
    syncHistoryFlags();
    editorRef.current.focus();
    refreshToolbarState();
  }, [onChange, syncHistoryFlags, refreshToolbarState]);

  const runExecCommand = useCallback(
    (command, val = null) => {
      const el = editorRef.current;
      if (!el) return;
      el.focus();
      document.execCommand(command, false, val);
      emitChange(true);
    },
    [emitChange]
  );

  const applyInlineStyleToSelection = useCallback(
    (styleProp, styleValue) => {
      const el = editorRef.current;
      if (!el) return false;
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return false;
      const range = sel.getRangeAt(0);
      if (!el.contains(range.commonAncestorContainer)) return false;

      const span = document.createElement('span');
      span.style[styleProp] = styleValue;
      try {
        const contents = range.extractContents();
        span.appendChild(contents);
        range.insertNode(span);
        sel.removeAllRanges();
        const newRange = document.createRange();
        newRange.selectNodeContents(span);
        sel.addRange(newRange);
        emitChange(true);
        return true;
      } catch {
        return false;
      }
    },
    [emitChange]
  );

  function handleFontSelect(e) {
    const nextFont = e.target.value;
    const appliedToSelection = applyInlineStyleToSelection('fontFamily', nextFont);
    if (!appliedToSelection && onFontFamilyChange) {
      onFontFamilyChange(nextFont);
    } else if (onFontFamilyChange && !editorRef.current?.textContent?.trim()) {
      onFontFamilyChange(nextFont);
    }
    editorRef.current?.focus();
  }

  function handleFontSizeSelect(e) {
    const nextSize = Number(e.target.value);
    const appliedToSelection = applyInlineStyleToSelection('fontSize', `${nextSize}pt`);
    if (!appliedToSelection && onFontSizeChange) {
      onFontSizeChange(nextSize);
    } else if (onFontSizeChange && !editorRef.current?.textContent?.trim()) {
      onFontSizeChange(nextSize);
    }
    editorRef.current?.focus();
  }

  function handleKeyDown(e) {
    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        e.preventDefault();
        handleRedo();
      } else if (key === 'b') {
        e.preventDefault();
        runExecCommand('bold');
      } else if (key === 'i') {
        e.preventDefault();
        runExecCommand('italic');
      } else if (key === 'u') {
        e.preventDefault();
        runExecCommand('underline');
      }
    }
  }

  function handlePaste(e) {
    // Keep clean plain-text or gentle paste without giant foreign Word dark styles
    const html = e.clipboardData?.getData('text/html');
    const plain = e.clipboardData?.getData('text/plain');
    if (html && !plain) return;
    if (plain && !html) return;
    if (plain) {
      e.preventDefault();
      document.execCommand('insertText', false, plain);
      emitChange(true);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      {/* MS Word Ribbon Formatting Toolbar */}
      <div className="mds-ribbon-toolbar no-print" role="toolbar" aria-label="Formatting Toolbar">
        <div className="mds-ribbon-group">
          <button
            type="button"
            className="mds-toolbar-btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
          >
            <Undo2 size={15} />
          </button>
          <button
            type="button"
            className="mds-toolbar-btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
          >
            <Redo2 size={15} />
          </button>
        </div>

        <div className="mds-ribbon-group">
          <select
            className="mds-toolbar-select"
            value={toolbarState.block}
            onChange={(e) => runExecCommand('formatBlock', `<${e.target.value}>`)}
            aria-label="Text style"
            title="Heading or Paragraph style"
          >
            {BLOCK_OPTIONS.map((opt) => (
              <option key={opt.tag} value={opt.tag}>
                {opt.label}
              </option>
            ))}
          </select>

          {!compact && (
            <>
              <select
                className="mds-toolbar-select"
                value={fontFamily}
                onChange={handleFontSelect}
                aria-label="Font family"
                title="Font family"
                style={{ maxWidth: 180 }}
              >
                {WRITING_FONTS.map((f) => (
                  <option key={f.id} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>

              <select
                className="mds-toolbar-select"
                value={fontSize}
                onChange={handleFontSizeSelect}
                aria-label="Font size"
                title="Font size"
              >
                {FONT_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size} pt
                  </option>
                ))}
              </select>
            </>
          )}
        </div>

        <div className="mds-ribbon-group">
          <button
            type="button"
            className={`mds-toolbar-btn ${toolbarState.bold ? 'active' : ''}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExecCommand('bold')}
            title="Bold (Ctrl+B)"
            aria-label="Bold"
          >
            <Bold size={15} />
          </button>
          <button
            type="button"
            className={`mds-toolbar-btn ${toolbarState.italic ? 'active' : ''}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExecCommand('italic')}
            title="Italic (Ctrl+I)"
            aria-label="Italic"
          >
            <Italic size={15} />
          </button>
          <button
            type="button"
            className={`mds-toolbar-btn ${toolbarState.underline ? 'active' : ''}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExecCommand('underline')}
            title="Underline (Ctrl+U)"
            aria-label="Underline"
          >
            <Underline size={15} />
          </button>
        </div>

        <div className="mds-ribbon-group">
          <button
            type="button"
            className={`mds-toolbar-btn ${toolbarState.align === 'left' ? 'active' : ''}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExecCommand('justifyLeft')}
            title="Align Left"
            aria-label="Align Left"
          >
            <AlignLeft size={15} />
          </button>
          <button
            type="button"
            className={`mds-toolbar-btn ${toolbarState.align === 'center' ? 'active' : ''}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExecCommand('justifyCenter')}
            title="Align Center"
            aria-label="Align Center"
          >
            <AlignCenter size={15} />
          </button>
          <button
            type="button"
            className={`mds-toolbar-btn ${toolbarState.align === 'right' ? 'active' : ''}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExecCommand('justifyRight')}
            title="Align Right"
            aria-label="Align Right"
          >
            <AlignRight size={15} />
          </button>
          <button
            type="button"
            className={`mds-toolbar-btn ${toolbarState.align === 'justify' ? 'active' : ''}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExecCommand('justifyFull')}
            title="Justify"
            aria-label="Justify"
          >
            <AlignJustify size={15} />
          </button>
        </div>

        <div className="mds-ribbon-group">
          <button
            type="button"
            className={`mds-toolbar-btn ${toolbarState.unorderedList ? 'active' : ''}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExecCommand('insertUnorderedList')}
            title="Bulleted List"
            aria-label="Bulleted List"
          >
            <List size={15} />
          </button>
          <button
            type="button"
            className={`mds-toolbar-btn ${toolbarState.orderedList ? 'active' : ''}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExecCommand('insertOrderedList')}
            title="Numbered List"
            aria-label="Numbered List"
          >
            <ListOrdered size={15} />
          </button>
          <button
            type="button"
            className="mds-toolbar-btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExecCommand('removeFormat')}
            title="Clear Formatting"
            aria-label="Clear Formatting"
          >
            <RemoveFormatting size={15} />
          </button>
        </div>
      </div>

      {/* Document Page Canvas */}
      {compact ? (
        <div
          style={{
            border: '1px solid var(--border-light)',
            borderTop: 'none',
            borderRadius: '0 0 8px 8px',
            padding: '16px 20px',
            backgroundColor: '#FFFFFF'
          }}
        >
          <div
            ref={editorRef}
            className="mds-editable compact"
            contentEditable
            suppressContentEditableWarning
            data-placeholder={placeholder}
            style={{
              fontFamily: fontFamily || WRITING_FONTS[0].value,
              fontSize: `${fontSize}pt`
            }}
            onInput={() => emitChange(false)}
            onKeyDown={handleKeyDown}
            onKeyUp={refreshToolbarState}
            onMouseUp={refreshToolbarState}
            onPaste={handlePaste}
          />
        </div>
      ) : (
        <div className="mds-paper-desk">
          <div className="mds-paper-sheet">
            {headerContent}
            <div
              ref={editorRef}
              className="mds-editable"
              contentEditable
              suppressContentEditableWarning
              data-placeholder={placeholder}
              style={{
                fontFamily: fontFamily || WRITING_FONTS[0].value,
                fontSize: `${fontSize}pt`
              }}
              onInput={() => emitChange(false)}
              onKeyDown={handleKeyDown}
              onKeyUp={refreshToolbarState}
              onMouseUp={refreshToolbarState}
              onPaste={handlePaste}
            />
          </div>
        </div>
      )}
    </div>
  );
}
