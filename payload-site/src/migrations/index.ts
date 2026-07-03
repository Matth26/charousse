import * as migration_20250929_111647 from './20250929_111647';
import * as migration_20260701_193427_charousse_stage_models from './20260701_193427_charousse_stage_models';
import * as migration_20260703_203048_charousse_pages_and_settings from './20260703_203048_charousse_pages_and_settings';
import * as migration_20260703_210656_charousse_media_sizes from './20260703_210656_charousse_media_sizes';

export const migrations = [
  {
    up: migration_20250929_111647.up,
    down: migration_20250929_111647.down,
    name: '20250929_111647',
  },
  {
    up: migration_20260701_193427_charousse_stage_models.up,
    down: migration_20260701_193427_charousse_stage_models.down,
    name: '20260701_193427_charousse_stage_models',
  },
  {
    up: migration_20260703_203048_charousse_pages_and_settings.up,
    down: migration_20260703_203048_charousse_pages_and_settings.down,
    name: '20260703_203048_charousse_pages_and_settings',
  },
  {
    up: migration_20260703_210656_charousse_media_sizes.up,
    down: migration_20260703_210656_charousse_media_sizes.down,
    name: '20260703_210656_charousse_media_sizes'
  },
];
