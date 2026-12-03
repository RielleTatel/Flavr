const fs = require('node:fs/promises');
const path = require('node:path');
const { withAndroidManifest, withDangerousMod } = require('@expo/config-plugins');

const legacyRules = `<?xml version="1.0" encoding="utf-8"?>
<full-backup-content>
  <exclude domain="root" path="." />
  <exclude domain="file" path="." />
  <exclude domain="database" path="." />
  <exclude domain="sharedpref" path="." />
  <exclude domain="external" path="." />
</full-backup-content>
`;

const extractionRules = `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
  <cloud-backup>
    <exclude domain="root" path="." />
    <exclude domain="file" path="." />
    <exclude domain="database" path="." />
    <exclude domain="sharedpref" path="." />
    <exclude domain="external" path="." />
  </cloud-backup>
  <device-transfer>
    <exclude domain="root" path="." />
    <exclude domain="file" path="." />
    <exclude domain="database" path="." />
    <exclude domain="sharedpref" path="." />
    <exclude domain="external" path="." />
  </device-transfer>
</data-extraction-rules>
`;

module.exports = function withAndroidBackupRules(config) {
  config = withAndroidManifest(config, (modConfig) => {
    const application = modConfig.modResults.manifest.application?.[0];
    if (!application) throw new Error('Flavr Android manifest has no application element.');
    application.$['android:fullBackupContent'] = '@xml/flavr_backup_rules';
    application.$['android:dataExtractionRules'] = '@xml/flavr_data_extraction_rules';
    return modConfig;
  });

  return withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const resourceDirectory = path.join(
        modConfig.modRequest.platformProjectRoot,
        'app',
        'src',
        'main',
        'res',
        'xml'
      );
      await fs.mkdir(resourceDirectory, { recursive: true });
      await Promise.all([
        fs.writeFile(path.join(resourceDirectory, 'flavr_backup_rules.xml'), legacyRules, 'utf8'),
        fs.writeFile(path.join(resourceDirectory, 'flavr_data_extraction_rules.xml'), extractionRules, 'utf8'),
      ]);
      return modConfig;
    },
  ]);
};
