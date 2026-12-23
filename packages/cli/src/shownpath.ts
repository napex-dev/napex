// The paths the output and the report files name: a relative one with `/` on every system, so Windows prints what macOS and Linux print (an absolute path is shown as the system writes it), and none of where Napex is installed.

import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { slashed } from '@napex/mirror';

/** The path of `to` as reached from the folder `from`. */
export const shownPath = (from: string, to: string): string => slashed(relative(from, to));

/** The folder that holds packages/, in a clone and in the installed package. */
const INSTALL = new URL('../../../', import.meta.url);

/** `text` with the files of the install named from its root, and a dependency's from its node_modules: a report file leaves the machine. */
export const withoutInstallPaths = (text: string): string =>
  text
    .replaceAll(INSTALL.href, '')
    .replaceAll(fileURLToPath(INSTALL), '')
    .replace(/(?:file:\/\/\/?)?(?:[A-Za-z]:)?[\\/][^\s()'"]*?[\\/](?=node_modules[\\/])/g, '');
