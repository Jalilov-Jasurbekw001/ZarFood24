const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');
const { customerBlockList } = require('./scripts/metro-ignore.cjs');

const config = getDefaultConfig(__dirname);

// Keep Metro's defaults and exclude only project-root non-mobile directories.
config.resolver.blockList = customerBlockList(__dirname, config.resolver.blockList);

module.exports = withNativeWind(config, { input: './global.css' });
