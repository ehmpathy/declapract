import { testAssetsDirectoryPath } from '@src/domain.operations/.test.assets/dirPath';

import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { listFilesInDirectory } from './listFilesInDirectory';

describe('listFilesInDirectory', () => {
  it('should only exclude output directories at the project root', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'declapract-'));
    try {
      for (const name of [
        'build',
        'dist',
        'coverage',
        'node_modules',
        '.git',
      ]) {
        for (const parent of [directory, join(directory, 'src', 'logic')]) {
          const dir = join(parent, name);
          await mkdir(dir, { recursive: true });
          await writeFile(join(dir, 'index.ts'), '');
        }
      }

      const paths = await listFilesInDirectory({ directory });
      expect(paths.sort()).toEqual([
        'src/logic/build/index.ts',
        'src/logic/coverage/index.ts',
        'src/logic/dist/index.ts',
      ]);

      await writeFile(join(directory, '.gitignore'), 'src/logic/dist/\n');
      const matches = await listFilesInDirectory({
        directory,
        pathGlob: 'src/logic/{build,dist}/*.ts',
      });
      expect(matches).toEqual(['src/logic/build/index.ts']);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('should find file paths', async () => {
    const paths = await listFilesInDirectory({ directory: __dirname });
    expect(paths).toContain('listFilesInDirectory.ts');
    expect(paths).toContain('listFilesInDirectory.integration.test.ts');
  });
  it('should find files nested in directory', async () => {
    const paths = await listFilesInDirectory({ directory: `${__dirname}/../` });
    expect(paths).toContain('filepaths/listFilesInDirectory.ts');
    expect(paths).toContain(
      'filepaths/listFilesInDirectory.integration.test.ts',
    );
    expect(paths).not.toContain('filepaths'); // should not reference the directory itself though
  });
  it('should find files in nested hidden directories', async () => {
    const directory = `${testAssetsDirectoryPath}/example-project-with-nested-hidden-dirs`;
    const paths = await listFilesInDirectory({ directory });

    // should find top-level file in hidden directory
    expect(paths).toContain('.hidden/top-level.ts');

    // should find file in nested hidden directory (the bug case)
    expect(paths).toContain('.hidden/.nested/deep-file.ts');

    // should find file in alternate hidden directory structure
    expect(paths).toContain('.hidden/visible/.another-hidden/deep-file.ts');

    // should find regular files too
    expect(paths).toContain('regular/file.ts');
  });
});
