import * as migration_20261206_133335 from './20261206_133335';
import * as migration_20261208_120000 from './20261208_120000';

export const migrations = [
  {
    up: migration_20261206_133335.up,
    down: migration_20261206_133335.down,
    name: '20261206_133335'
  },
  {
    up: migration_20261208_120000.up,
    down: migration_20261208_120000.down,
    name: '20261208_120000'
  },
];
