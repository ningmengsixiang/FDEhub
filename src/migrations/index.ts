import * as migration_20261206_133335 from './20261206_133335';
import * as migration_20261213_100000_courses_learning from './20261213_100000_courses_learning';

export const migrations = [
  {
    up: migration_20261206_133335.up,
    down: migration_20261206_133335.down,
    name: '20261206_133335'
  },
  {
    up: migration_20261213_100000_courses_learning.up,
    down: migration_20261213_100000_courses_learning.down,
    name: '20261213_100000_courses_learning'
  },
];
