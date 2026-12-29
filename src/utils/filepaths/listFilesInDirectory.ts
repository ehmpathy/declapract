import globby from 'globby';

/**
 * Ignore dependencies and git metadata at any depth. Output directory names
 * can also be source directories (e.g. src/logic/build), so only skip them at the root.
 */
const DEFAULT_IGNORE_PATTERNS: string[] = [
  '**/node_modules/**',
  '**/.git/**',
  'dist/**',
  'build/**',
  'coverage/**',
];

/**
 * .what = returns paths to all files inside this directory or its nested directories
 * .why = enables recursive file discovery for practice evaluation
 *
 * .note = respects .gitignore patterns automatically via globby, with fallback ignores
 */
export const listFilesInDirectory = async ({
  directory,
  pathGlob = '**/*',
}: {
  directory: string;
  pathGlob?: string;
}): Promise<string[]> =>
  globby(pathGlob, {
    cwd: directory,
    dot: true,
    onlyFiles: true,
    gitignore: true,
    ignore: DEFAULT_IGNORE_PATTERNS,
  });
