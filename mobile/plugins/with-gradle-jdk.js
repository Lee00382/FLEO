const { withDangerousMod } = require('expo/config-plugins');
const fs = require('node:fs/promises');
const path = require('node:path');

module.exports = function withGradleJdk(config) {
  return withDangerousMod(config, ['android', async config => {
    const directory = path.join(config.modRequest.platformProjectRoot, 'gradle');
    await fs.mkdir(directory, { recursive: true });
    await fs.writeFile(path.join(directory, 'gradle-daemon-jvm.properties'), 'toolchainVersion=17\n', 'utf8');
    return config;
  }]);
};
