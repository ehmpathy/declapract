import { mkdtemp } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';

import { testAssetsDirectoryPath } from '@src/domain.operations/.test.assets/dirPath';
import { removeDirectoryAsync } from '@src/utils/fileio/removeDirectoryAsync';
import { writeFileAsync } from '@src/utils/fileio/writeFileAsync';
import { listFilesInDirectory } from '@src/utils/filepaths/listFilesInDirectory';
import { log } from '@src/utils/logger';

import { compile } from './compile';

const logSpy = jest.spyOn(console, 'log').mockImplementation(() => log.debug); // swap to log debug so its not displaying during tests by default

describe('compile', () => {
  beforeEach(() => {
    logSpy.mockClear();
  });

  it("should be able to correctly compile declarations, with '*' substitution", async () => {
    const srcDir = `${testAssetsDirectoryPath}/example-best-practices-compile-for-package-repo/src`;
    const distDir = `${testAssetsDirectoryPath}/example-best-practices-compile-for-package-repo/dist`;

    // clean up the test env
    await removeDirectoryAsync({
      directory: distDir,
    });

    // compile
    await compile({
      sourceDirectory: srcDir,
      distributionDirectory: distDir,
    });

    // and check that the files are correctly defined
    const filesInDistDir = await listFilesInDirectory({ directory: distDir });
    expect(filesInDistDir).toContain(
      'practices/directory-structure-src/best-practice/src/domain.operations/<star><star>/<star>.ts.declapract.ts', // should replace `*` with `<star>`
    );
    expect(filesInDistDir).not.toContain(
      'practices/prettier/best-practice/package.json.declapract.test.ts', // should skip .declapract.test.ts files
    );
    expect(filesInDistDir.sort()).toMatchSnapshot();

    // and check display output
    expect(logSpy.mock.calls).toMatchSnapshot();
  });

  it('omits practice tests and snapshots but keeps consumer test templates', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'declapract-compile-'));
    const sourceDirectory = join(directory, 'src');
    const distributionDirectory = join(directory, 'dist');
    const practice = 'practices/example/best-practice';
    try {
      for (const file of [
        'example.declapract.test.ts',
        'example.declapract.integration.test.ts',
        '__snapshots__/example.declapract.test.ts.snap',
        '__snapshots__/example.declapract.integration.test.ts.snap',
        'example.integration.test.ts',
        'example.declapract.ts',
      ]) {
        await writeFileAsync({
          path: join(sourceDirectory, practice, file),
          content: 'fixture',
        });
      }

      await compile({ sourceDirectory, distributionDirectory });
      const files = await listFilesInDirectory({
        directory: distributionDirectory,
      });
      expect(files.sort()).toEqual([
        `${practice}/example.declapract.ts`,
        `${practice}/example.integration.test.ts`,
      ]);
    } finally {
      await removeDirectoryAsync({ directory });
    }
  });
});
