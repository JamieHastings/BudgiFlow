const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

const nodeBuiltinStubs = new Set([
  'node:crypto', 'crypto',
  'node:net', 'node:tls',
  'node:http', 'node:https',
  'node:stream', 'node:buffer',
  'node:util', 'node:events',
  'node:path', 'node:os',
  'node:fs', 'fs',
]);

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (nodeBuiltinStubs.has(moduleName)) {
    return { type: 'empty' };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
