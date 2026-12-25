// Email templates of source (`email/<Folder>/<Name>.email-meta.xml` and its `.email` HTML) as the EmailTemplate rows every test sees in an org (docs/explanation/design/project.md).

import { childText, type SourceFile } from '@napex/schema';

type Row = Record<string, string | number | boolean | null>;

export function emailTemplateRow(file: SourceFile): Row {
  const root = file.xml();
  const developerName = decodeURIComponent(file.name);
  const html = file.sibling(file.fileName.slice(0, -'-meta.xml'.length));
  return {
    DeveloperName: developerName,
    Name: childText(root, 'name') ?? developerName,
    Subject: childText(root, 'subject') ?? null,
    Description: childText(root, 'description') ?? null,
    Body: childText(root, 'textOnly') ?? null,
    HtmlValue: html?.text() ?? null,
    FolderName: decodeURIComponent(file.folder),
    IsActive: childText(root, 'available') !== 'false',
    TemplateType: childText(root, 'type') ?? 'text',
    TemplateStyle: childText(root, 'style') ?? 'none',
    UiType: childText(root, 'uiType') ?? 'Aloha',
    Encoding: childText(root, 'encodingKey') ?? 'UTF-8',
  };
}

export function emailFolderRow(file: SourceFile): Row {
  const root = file.xml();
  const developerName = decodeURIComponent(file.name);
  const names = { DeveloperName: developerName, Name: childText(root, 'name') ?? developerName };
  if (root.name === 'EmailTemplateFolder') return { ...names, Type: 'EmailTemplate', AccessType: 'Hidden', IsReadonly: true };
  return { ...names, Type: 'Email', AccessType: childText(root, 'accessType') ?? 'Public' };
}
