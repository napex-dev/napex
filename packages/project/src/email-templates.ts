// Email templates of source (`email/<Folder>/<Name>.email-meta.xml` and its `.email` HTML) as the EmailTemplate rows every test sees in an org (docs/explanation/design/project.md).

import type { SourceFile } from '@napex/mirror';

type Row = Record<string, string | number | boolean | null>;

const tag = (xml: string, name: string): string | undefined => {
  const text = new RegExp(`<${name}>([\\s\\S]*?)</${name}>`).exec(xml)?.[1];
  return text === undefined ? undefined : text.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&apos;', "'").replaceAll('&amp;', '&');
};

/** The row of the template whose metadata file this is, without an Id. */
export function emailTemplateRow(file: SourceFile): Row {
  const xml = file.text();
  const developerName = decodeURIComponent(file.name);
  const html = file.sibling(file.fileName.slice(0, -'-meta.xml'.length));
  return {
    DeveloperName: developerName,
    Name: tag(xml, 'name') ?? developerName,
    Subject: tag(xml, 'subject') ?? null,
    Description: tag(xml, 'description') ?? null,
    Body: tag(xml, 'textOnly') ?? null,
    HtmlValue: html?.text() ?? null,
    FolderName: decodeURIComponent(file.folder),
    IsActive: tag(xml, 'available') !== 'false',
    TemplateType: tag(xml, 'type') ?? 'text',
    TemplateStyle: tag(xml, 'style') ?? 'none',
    UiType: tag(xml, 'uiType') ?? 'Aloha',
    Encoding: tag(xml, 'encodingKey') ?? 'UTF-8',
  };
}

/**
 * The row of the email folder whose metadata file this is, without an Id. Both kinds of folder have the suffix `.emailFolder-meta.xml`: a classic one has the root element EmailFolder, a Lightning
 * one EmailTemplateFolder, which names no access: the org says Hidden and read only of it (case messaging/152).
 */
export function emailFolderRow(file: SourceFile): Row {
  const xml = file.text();
  const developerName = decodeURIComponent(file.name);
  const names = { DeveloperName: developerName, Name: tag(xml, 'name') ?? developerName };
  if (/<EmailTemplateFolder[\s>]/.test(xml)) return { ...names, Type: 'EmailTemplate', AccessType: 'Hidden', IsReadonly: true };
  return { ...names, Type: 'Email', AccessType: tag(xml, 'accessType') ?? 'Public' };
}
