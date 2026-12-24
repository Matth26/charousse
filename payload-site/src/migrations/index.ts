import * as migration_20250929_111647 from './20250929_111647';
import * as migration_20260701_193427_charousse_stage_models from './20260701_193427_charousse_stage_models';
import * as migration_20260703_203048_charousse_pages_and_settings from './20260703_203048_charousse_pages_and_settings';
import * as migration_20260703_210656_charousse_media_sizes from './20260703_210656_charousse_media_sizes';
import * as migration_20260711_130637_seasonal_issues from './20260711_130637_seasonal_issues';
import * as migration_20260711_140127_tarifs_page_blocks from './20260711_140127_tarifs_page_blocks';
import * as migration_20260711_140825_seasonal_brevo_lock from './20260711_140825_seasonal_brevo_lock';
import * as migration_20260711_141710_access_guide from './20260711_141710_access_guide';
import * as migration_20260712_000000_remove_access_guide_google_maps_warning from './20260712_000000_remove_access_guide_google_maps_warning';
import * as migration_20261114_095114_payload_3_93_upgrade from './20261114_095114_payload_3_93_upgrade';
import * as migration_20261114_103350_members from './20261114_103350_members';
import * as migration_20261115_173050_text_image_blocks from './20261115_173050_text_image_blocks';
import * as migration_20261115_174726_text_image_links from './20261115_174726_text_image_links';
import * as migration_20261115_181856_remove_dead_fields from './20261115_181856_remove_dead_fields';
import * as migration_20261115_190000_tarifs_slug from './20261115_190000_tarifs_slug';
import * as migration_20261116_101256_stage_times from './20261116_101256_stage_times';
import * as migration_20261116_105247_stage_kind from './20261116_105247_stage_kind';
import * as migration_20261116_120000_media_objectkey_column from './20261116_120000_media_objectkey_column';
import * as migration_20261224_185108_membership_receipt_sent_at from './20261224_185108_membership_receipt_sent_at';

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
    name: '20260703_210656_charousse_media_sizes',
  },
  {
    up: migration_20260711_130637_seasonal_issues.up,
    down: migration_20260711_130637_seasonal_issues.down,
    name: '20260711_130637_seasonal_issues',
  },
  {
    up: migration_20260711_140127_tarifs_page_blocks.up,
    down: migration_20260711_140127_tarifs_page_blocks.down,
    name: '20260711_140127_tarifs_page_blocks',
  },
  {
    up: migration_20260711_140825_seasonal_brevo_lock.up,
    down: migration_20260711_140825_seasonal_brevo_lock.down,
    name: '20260711_140825_seasonal_brevo_lock',
  },
  {
    up: migration_20260711_141710_access_guide.up,
    down: migration_20260711_141710_access_guide.down,
    name: '20260711_141710_access_guide',
  },
  {
    up: migration_20260712_000000_remove_access_guide_google_maps_warning.up,
    down: migration_20260712_000000_remove_access_guide_google_maps_warning.down,
    name: '20260712_000000_remove_access_guide_google_maps_warning',
  },
  {
    up: migration_20261114_095114_payload_3_93_upgrade.up,
    down: migration_20261114_095114_payload_3_93_upgrade.down,
    name: '20261114_095114_payload_3_93_upgrade',
  },
  {
    up: migration_20261114_103350_members.up,
    down: migration_20261114_103350_members.down,
    name: '20261114_103350_members',
  },
  {
    up: migration_20261115_173050_text_image_blocks.up,
    down: migration_20261115_173050_text_image_blocks.down,
    name: '20261115_173050_text_image_blocks',
  },
  {
    up: migration_20261115_174726_text_image_links.up,
    down: migration_20261115_174726_text_image_links.down,
    name: '20261115_174726_text_image_links',
  },
  {
    up: migration_20261115_181856_remove_dead_fields.up,
    down: migration_20261115_181856_remove_dead_fields.down,
    name: '20261115_181856_remove_dead_fields',
  },
  {
    up: migration_20261115_190000_tarifs_slug.up,
    down: migration_20261115_190000_tarifs_slug.down,
    name: '20261115_190000_tarifs_slug',
  },
  {
    up: migration_20261116_101256_stage_times.up,
    down: migration_20261116_101256_stage_times.down,
    name: '20261116_101256_stage_times',
  },
  {
    up: migration_20261116_105247_stage_kind.up,
    down: migration_20261116_105247_stage_kind.down,
    name: '20261116_105247_stage_kind',
  },
  {
    up: migration_20261116_120000_media_objectkey_column.up,
    down: migration_20261116_120000_media_objectkey_column.down,
    name: '20261116_120000_media_objectkey_column',
  },
  {
    up: migration_20261224_185108_membership_receipt_sent_at.up,
    down: migration_20261224_185108_membership_receipt_sent_at.down,
    name: '20261224_185108_membership_receipt_sent_at'
  },
];
