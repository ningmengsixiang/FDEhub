import * as migration_20261206_133335 from './20261206_133335';
import * as migration_20261208_120000 from './20261208_120000';
import * as migration_20261210_130000 from './20261210_130000';
import * as migration_20261210_140000 from './20261210_140000';
import * as migration_20261211_083000 from './20261211_083000';
import * as migration_20261211_090000 from './20261211_090000';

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
  {
    up: migration_20261210_130000.up,
    down: migration_20261210_130000.down,
    name: '20261210_130000'
  },
  {
    up: migration_20261210_140000.up,
    down: migration_20261210_140000.down,
    name: '20261210_140000'
  },
  {
    up: migration_20261211_083000.up,
    down: migration_20261211_083000.down,
    name: '20261211_083000'
  },
  {
    up: migration_20261211_090000.up,
    down: migration_20261211_090000.down,
    name: '20261211_090000'
  },
];
