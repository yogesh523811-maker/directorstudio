import {
  formatDate,
  formatSceneHeading,
  getStoryStats,
  htmlToBlocks,
  sanitizeFilename,
  stripHtml
} from './storyUtils.js';

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function normalizePdfText(str) {
  return String(str || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2014/g, ' -- ')
    .replace(/\u2013/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ');
}

export function buildPlainTextStory(story) {
  const stats = getStoryStats(story);
  const lines = [];
  const divider = '='.repeat(68);
  const subDivider = '-'.repeat(68);

  lines.push(divider);
  lines.push((story.title || 'UNTITLED STORY').toUpperCase());
  lines.push(divider);
  lines.push(`Story Type : ${story.storyType || 'Feature Film'}`);
  lines.push(`Genre      : ${story.genre || 'Drama'}`);
  lines.push(`Language   : ${story.language || 'English'}`);
  lines.push(`Director   : ${story.directorName || 'Unspecified'}`);
  lines.push(`Last Edited: ${formatDate(story.updatedAt)}`);
  lines.push(`Total Words: ${stats.totalWords.toLocaleString()} words | Scenes: ${stats.sceneCount} | Characters: ${stats.characterCount}`);
  if (story.description) {
    lines.push('');
    lines.push('LOGLINE / DESCRIPTION:');
    lines.push(story.description.trim());
  }
  lines.push('');

  const docBlocks = htmlToBlocks(story.documentHtml || '');
  if (docBlocks.length > 0) {
    lines.push(divider);
    lines.push('STORY DOCUMENT / TREATMENT');
    lines.push(divider);
    lines.push('');
    for (const block of docBlocks) {
      const text = block.runs.map((r) => r.text).join('').trim();
      if (!text) continue;
      if (block.type === 'h1') {
        lines.push(text.toUpperCase());
        lines.push('-'.repeat(Math.min(60, text.length)));
      } else if (block.type === 'h2' || block.type === 'h3') {
        lines.push(text);
      } else if (block.type === 'li') {
        const prefix = block.ordered ? `${block.index}. ` : '• ';
        lines.push(`  ${prefix}${text}`);
      } else if (block.type === 'blockquote') {
        lines.push(`  > ${text}`);
      } else {
        lines.push(text);
      }
      lines.push('');
    }
  }

  const scenes = Array.isArray(story.scenes) ? story.scenes : [];
  if (scenes.length > 0) {
    lines.push(divider);
    lines.push('SCENES & SCREENPLAY');
    lines.push(divider);
    lines.push('');

    scenes.forEach((scene, index) => {
      lines.push(`SCENE ${index + 1}: ${formatSceneHeading(scene)}`);
      if (scene.title) {
        lines.push(`[${scene.title}]`);
      }
      lines.push(subDivider);

      const actionText = stripHtml(scene.descriptionHtml || '');
      if (actionText) {
        lines.push(actionText);
        lines.push('');
      }

      const dialogues = Array.isArray(scene.dialogues) ? scene.dialogues : [];
      for (const d of dialogues) {
        const charName = (d.characterName || 'CHARACTER').toUpperCase();
        lines.push(`                    ${charName}`);
        if (d.parenthetical && d.parenthetical.trim()) {
          const p = d.parenthetical.trim().replace(/^\(|\)$/g, '');
          lines.push(`                (${p})`);
        }
        const wrappedDialogue = (d.text || '').split(/\n+/);
        for (const dl of wrappedDialogue) {
          lines.push(`          ${dl}`);
        }
        lines.push('');
      }
      lines.push('');
    });
  }

  const characters = Array.isArray(story.characters) ? story.characters : [];
  if (characters.length > 0) {
    lines.push(divider);
    lines.push('CHARACTER PROFILES');
    lines.push(divider);
    lines.push('');
    characters.forEach((c, idx) => {
      lines.push(`${idx + 1}. ${c.name || 'Unnamed Character'}${c.age ? ` (Age ${c.age})` : ''} — ${c.role || 'Role Unspecified'}`);
      if (c.personality) lines.push(`   Personality  : ${c.personality}`);
      if (c.appearance) lines.push(`   Appearance   : ${c.appearance}`);
      if (c.background) lines.push(`   Background   : ${c.background}`);
      if (c.relationships) lines.push(`   Relationships: ${c.relationships}`);
      lines.push('');
    });
  }

  return lines.join('\n');
}

export function exportStoryAsTxt(story) {
  const content = buildPlainTextStory(story);
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFilename(story.title)}.txt`);
}

function mapAlignment(align, AlignmentType) {
  switch (align) {
    case 'center':
      return AlignmentType.CENTER;
    case 'right':
      return AlignmentType.RIGHT;
    case 'justify':
      return AlignmentType.JUSTIFIED;
    default:
      return AlignmentType.LEFT;
  }
}

export async function exportStoryAsDocx(story) {
  const {
    AlignmentType,
    BorderStyle,
    Document,
    HeadingLevel,
    Packer,
    PageBreak,
    Paragraph,
    TextRun
  } = await import('docx');

  const children = [];
  const docFont = 'Courier New';

  // Title Page Header Block
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 1440, after: 240 },
      children: [
        new TextRun({
          text: (story.title || 'UNTITLED STORY').toUpperCase(),
          bold: true,
          size: 40,
          font: docFont
        })
      ]
    })
  );

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: `Written & Directed by ${story.directorName || 'Director Studio'}`,
          size: 24,
          font: docFont
        })
      ]
    })
  );

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 360 },
      children: [
        new TextRun({
          text: `${story.storyType || 'Feature Film'}  |  ${story.genre || 'Drama'}  |  ${story.language || 'English'}`,
          size: 20,
          color: '475569',
          font: docFont
        })
      ]
    })
  );

  if (story.description) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 240, after: 480 },
        indent: { left: 720, right: 720 },
        children: [
          new TextRun({
            text: story.description.trim(),
            italics: true,
            size: 22,
            font: docFont
          })
        ]
      })
    );
  }

  // Story Document Section
  const docBlocks = htmlToBlocks(story.documentHtml || '');
  if (docBlocks.length > 0) {
    children.push(new Paragraph({ children: [new PageBreak()] }));
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 120, after: 200 },
        border: {
          bottom: { color: '38BDF8', size: 6, style: BorderStyle.SINGLE, space: 4 }
        },
        children: [
          new TextRun({
            text: 'STORY DOCUMENT',
            bold: true,
            size: 28,
            font: 'Calibri'
          })
        ]
      })
    );

    for (const block of docBlocks) {
      const textRuns = block.runs.map(
        (run) =>
          new TextRun({
            text: run.text,
            bold: run.bold || block.type.startsWith('h'),
            italics: run.italic || block.type === 'blockquote',
            underline: run.underline ? {} : undefined,
            font: 'Calibri',
            size:
              block.type === 'h1'
                ? 32
                : block.type === 'h2'
                  ? 26
                  : block.type === 'h3'
                    ? 24
                    : 22
          })
      );

      if (block.type === 'li') {
        children.push(
          new Paragraph({
            alignment: mapAlignment(block.align, AlignmentType),
            indent: { left: 540 },
            spacing: { after: 100 },
            children: [
              new TextRun({
                text: block.ordered ? `${block.index}. ` : '• ',
                bold: true,
                font: 'Calibri',
                size: 22
              }),
              ...textRuns
            ]
          })
        );
      } else {
        children.push(
          new Paragraph({
            heading:
              block.type === 'h1'
                ? HeadingLevel.HEADING_1
                : block.type === 'h2'
                  ? HeadingLevel.HEADING_2
                  : block.type === 'h3'
                    ? HeadingLevel.HEADING_3
                    : undefined,
            alignment: mapAlignment(block.align, AlignmentType),
            indent: block.type === 'blockquote' ? { left: 540 } : undefined,
            spacing: {
              before: block.type.startsWith('h') ? 220 : 40,
              after: block.type.startsWith('h') ? 120 : 140
            },
            children: textRuns
          })
        );
      }
    }
  }

  // Scenes & Screenplay Section
  const scenes = Array.isArray(story.scenes) ? story.scenes : [];
  if (scenes.length > 0) {
    children.push(new Paragraph({ children: [new PageBreak()] }));
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 300 },
        children: [
          new TextRun({
            text: `${(story.title || 'UNTITLED').toUpperCase()} — SCREENPLAY`,
            bold: true,
            size: 26,
            font: docFont
          })
        ]
      })
    );

    scenes.forEach((scene, index) => {
      children.push(
        new Paragraph({
          spacing: { before: 280, after: 120 },
          children: [
            new TextRun({
              text: `SCENE ${index + 1}: ${formatSceneHeading(scene)}`,
              bold: true,
              size: 24,
              font: docFont
            })
          ]
        })
      );

      if (scene.title) {
        children.push(
          new Paragraph({
            spacing: { after: 120 },
            children: [
              new TextRun({
                text: `[${scene.title}]`,
                italics: true,
                size: 20,
                color: '475569',
                font: docFont
              })
            ]
          })
        );
      }

      const sceneBlocks = htmlToBlocks(scene.descriptionHtml || '');
      for (const block of sceneBlocks) {
        children.push(
          new Paragraph({
            spacing: { after: 160 },
            children: block.runs.map(
              (run) =>
                new TextRun({
                  text: run.text,
                  bold: run.bold,
                  italics: run.italic,
                  underline: run.underline ? {} : undefined,
                  size: 24,
                  font: docFont
                })
            )
          })
        );
      }

      const dialogues = Array.isArray(scene.dialogues) ? scene.dialogues : [];
      for (const d of dialogues) {
        children.push(
          new Paragraph({
            indent: { left: 2880 },
            spacing: { before: 140, after: 20 },
            children: [
              new TextRun({
                text: (d.characterName || 'CHARACTER').toUpperCase(),
                bold: true,
                size: 24,
                font: docFont
              })
            ]
          })
        );

        if (d.parenthetical && d.parenthetical.trim()) {
          const p = d.parenthetical.trim().replace(/^\(|\)$/g, '');
          children.push(
            new Paragraph({
              indent: { left: 2160, right: 1800 },
              spacing: { after: 20 },
              children: [
                new TextRun({
                  text: `(${p})`,
                  italics: true,
                  size: 22,
                  font: docFont
                })
              ]
            })
          );
        }

        children.push(
          new Paragraph({
            indent: { left: 1440, right: 1440 },
            spacing: { after: 160 },
            children: [
              new TextRun({
                text: d.text || '',
                size: 24,
                font: docFont
              })
            ]
          })
        );
      }
    });
  }

  // Characters Appendix
  const characters = Array.isArray(story.characters) ? story.characters : [];
  if (characters.length > 0) {
    children.push(new Paragraph({ children: [new PageBreak()] }));
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 120, after: 240 },
        border: {
          bottom: { color: '38BDF8', size: 6, style: BorderStyle.SINGLE, space: 4 }
        },
        children: [
          new TextRun({
            text: 'CHARACTER PROFILES',
            bold: true,
            size: 28,
            font: 'Calibri'
          })
        ]
      })
    );

    characters.forEach((char) => {
      children.push(
        new Paragraph({
          spacing: { before: 200, after: 80 },
          children: [
            new TextRun({
              text: `${char.name || 'Unnamed'}${char.age ? ` (Age ${char.age})` : ''} — ${char.role || 'Character'}`,
              bold: true,
              size: 24,
              font: 'Calibri'
            })
          ]
        })
      );

      const fields = [
        ['Personality', char.personality],
        ['Appearance', char.appearance],
        ['Background', char.background],
        ['Relationships', char.relationships]
      ];
      for (const [label, val] of fields) {
        if (val && val.trim()) {
          children.push(
            new Paragraph({
              spacing: { after: 60 },
              indent: { left: 360 },
              children: [
                new TextRun({ text: `${label}: `, bold: true, size: 22, font: 'Calibri' }),
                new TextRun({ text: val.trim(), size: 22, font: 'Calibri' })
              ]
            })
          );
        }
      }
    });
  }

  const doc = new Document({
    creator: story.directorName || 'My Director Studio',
    title: story.title || 'Untitled Story',
    description: story.description || '',
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1440,
              right: 1440,
              bottom: 1440,
              left: 1440
            }
          }
        },
        children
      }
    ]
  });

  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, `${sanitizeFilename(story.title)}.docx`);
}

export async function exportStoryAsPdf(story) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 72; // 1 inch
  const marginTop = 72;
  const marginBottom = 64;
  const maxLineWidth = pageWidth - marginX * 2;
  let y = marginTop;
  let pageNum = 1;

  function addFooterHeader() {
    doc.setFont('courier', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(normalizePdfText((story.title || 'UNTITLED').toUpperCase()), marginX, 40);
    doc.text(`Page ${pageNum}`, pageWidth - marginX, 40, { align: 'right' });
    doc.setTextColor(15, 23, 42);
  }

  function newPage() {
    doc.addPage();
    pageNum += 1;
    addFooterHeader();
    y = marginTop;
  }

  function ensureSpace(neededHeight) {
    if (y + neededHeight > pageHeight - marginBottom) {
      newPage();
    }
  }

  function writeWrapped(text, options = {}) {
    const {
      x = marginX,
      width = maxLineWidth,
      font = 'courier',
      style = 'normal',
      size = 12,
      lineHeight = 16,
      align = 'left',
      spaceAfter = 6,
      color = [15, 23, 42]
    } = options;

    const clean = normalizePdfText(text);
    if (!clean.trim()) return;

    doc.setFont(font, style);
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);

    const lines = doc.splitTextToSize(clean, width);
    for (const line of lines) {
      ensureSpace(lineHeight);
      if (align === 'center') {
        doc.text(line, pageWidth / 2, y, { align: 'center' });
      } else if (align === 'right') {
        doc.text(line, x + width, y, { align: 'right' });
      } else {
        doc.text(line, x, y);
      }
      y += lineHeight;
    }
    y += spaceAfter;
  }

  // Title Page
  y = 220;
  writeWrapped((story.title || 'UNTITLED STORY').toUpperCase(), {
    font: 'courier',
    style: 'bold',
    size: 22,
    lineHeight: 28,
    align: 'center',
    spaceAfter: 18
  });

  writeWrapped(`Written & Directed by ${story.directorName || 'Director Studio'}`, {
    font: 'courier',
    style: 'normal',
    size: 13,
    lineHeight: 18,
    align: 'center',
    spaceAfter: 14
  });

  writeWrapped(
    `${story.storyType || 'Feature Film'}  |  ${story.genre || 'Drama'}  |  ${story.language || 'English'}`,
    {
      font: 'helvetica',
      style: 'normal',
      size: 10,
      lineHeight: 16,
      align: 'center',
      color: [71, 85, 105],
      spaceAfter: 28
    }
  );

  if (story.description) {
    writeWrapped(story.description, {
      x: marginX + 48,
      width: maxLineWidth - 96,
      font: 'helvetica',
      style: 'italic',
      size: 11,
      lineHeight: 17,
      align: 'center',
      color: [51, 65, 85],
      spaceAfter: 24
    });
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Prepared in My Director Studio  •  ${formatDate(story.updatedAt)}`, pageWidth / 2, pageHeight - 72, {
    align: 'center'
  });

  // Story Document
  const docBlocks = htmlToBlocks(story.documentHtml || '');
  if (docBlocks.length > 0) {
    newPage();
    writeWrapped('STORY DOCUMENT', {
      font: 'helvetica',
      style: 'bold',
      size: 14,
      lineHeight: 20,
      color: [2, 132, 199],
      spaceAfter: 12
    });

    for (const block of docBlocks) {
      const text = block.runs.map((r) => r.text).join('');
      if (block.type === 'h1') {
        writeWrapped(text, {
          font: 'helvetica',
          style: 'bold',
          size: 16,
          lineHeight: 22,
          align: block.align,
          spaceAfter: 8
        });
      } else if (block.type === 'h2' || block.type === 'h3') {
        writeWrapped(text, {
          font: 'helvetica',
          style: 'bold',
          size: 13,
          lineHeight: 18,
          align: block.align,
          spaceAfter: 6
        });
      } else if (block.type === 'li') {
        const prefix = block.ordered ? `${block.index}. ` : '- ';
        writeWrapped(`${prefix}${text}`, {
          x: marginX + 18,
          width: maxLineWidth - 18,
          font: 'helvetica',
          style: 'normal',
          size: 11,
          lineHeight: 16,
          spaceAfter: 4
        });
      } else {
        writeWrapped(text, {
          font: 'helvetica',
          style: block.type === 'blockquote' ? 'italic' : 'normal',
          x: block.type === 'blockquote' ? marginX + 20 : marginX,
          width: block.type === 'blockquote' ? maxLineWidth - 20 : maxLineWidth,
          size: 11,
          lineHeight: 16,
          align: block.align,
          spaceAfter: 8
        });
      }
    }
  }

  // Scenes & Screenplay
  const scenes = Array.isArray(story.scenes) ? story.scenes : [];
  if (scenes.length > 0) {
    newPage();
    writeWrapped('SCREENPLAY & SCENES', {
      font: 'courier',
      style: 'bold',
      size: 14,
      lineHeight: 20,
      color: [2, 132, 199],
      spaceAfter: 16
    });

    scenes.forEach((scene, index) => {
      ensureSpace(64);
      writeWrapped(`SCENE ${index + 1}: ${formatSceneHeading(scene)}`, {
        font: 'courier',
        style: 'bold',
        size: 12,
        lineHeight: 16,
        spaceAfter: scene.title ? 2 : 8
      });

      if (scene.title) {
        writeWrapped(`[${scene.title}]`, {
          font: 'courier',
          style: 'italic',
          size: 10,
          lineHeight: 14,
          color: [71, 85, 105],
          spaceAfter: 8
        });
      }

      const actionText = stripHtml(scene.descriptionHtml || '');
      if (actionText) {
        for (const para of actionText.split(/\n+/)) {
          writeWrapped(para, {
            font: 'courier',
            style: 'normal',
            size: 11,
            lineHeight: 15,
            spaceAfter: 8
          });
        }
      }

      const dialogues = Array.isArray(scene.dialogues) ? scene.dialogues : [];
      for (const d of dialogues) {
        ensureSpace(48);
        writeWrapped((d.characterName || 'CHARACTER').toUpperCase(), {
          x: marginX + 160,
          width: maxLineWidth - 160,
          font: 'courier',
          style: 'bold',
          size: 11,
          lineHeight: 14,
          spaceAfter: 2
        });

        if (d.parenthetical && d.parenthetical.trim()) {
          const p = d.parenthetical.trim().replace(/^\(|\)$/g, '');
          writeWrapped(`(${p})`, {
            x: marginX + 120,
            width: maxLineWidth - 220,
            font: 'courier',
            style: 'italic',
            size: 10,
            lineHeight: 13,
            spaceAfter: 2
          });
        }

        writeWrapped(d.text || '', {
          x: marginX + 80,
          width: maxLineWidth - 160,
          font: 'courier',
          style: 'normal',
          size: 11,
          lineHeight: 15,
          spaceAfter: 10
        });
      }

      y += 8;
    });
  }

  // Characters Appendix
  const characters = Array.isArray(story.characters) ? story.characters : [];
  if (characters.length > 0) {
    newPage();
    writeWrapped('CHARACTER PROFILES', {
      font: 'helvetica',
      style: 'bold',
      size: 14,
      lineHeight: 20,
      color: [2, 132, 199],
      spaceAfter: 14
    });

    characters.forEach((char) => {
      ensureSpace(64);
      writeWrapped(
        `${char.name || 'Unnamed'}${char.age ? ` (Age ${char.age})` : ''} -- ${char.role || 'Character'}`,
        {
          font: 'helvetica',
          style: 'bold',
          size: 12,
          lineHeight: 16,
          spaceAfter: 4
        }
      );

      const fields = [
        ['Personality', char.personality],
        ['Appearance', char.appearance],
        ['Background', char.background],
        ['Relationships', char.relationships]
      ];
      for (const [label, val] of fields) {
        if (val && val.trim()) {
          writeWrapped(`${label}: ${val.trim()}`, {
            x: marginX + 14,
            width: maxLineWidth - 14,
            font: 'helvetica',
            style: 'normal',
            size: 10,
            lineHeight: 15,
            spaceAfter: 3
          });
        }
      }
      y += 8;
    });
  }

  const blob = doc.output('blob');
  triggerDownload(blob, `${sanitizeFilename(story.title)}.pdf`);
}
