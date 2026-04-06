import { ClaudeProvider } from './claude-provider.js';
import { OpencodeProvider } from './opencode-provider.js';

// Provider registry
const providers = {
  claude: ClaudeProvider,
  opencode: OpencodeProvider
};

// Provider instance cache
const providerInstances = new Map();
const providerStatuses = new Map(
  Object.keys(providers).map((name) => [name, { available: true, message: null }])
);

/**
 * Get a provider instance by name
 * Instances are cached and reused
 *
 * @param {string} providerName - 'claude' or 'opencode'
 * @param {Object} [config] - Provider configuration
 * @returns {BaseProvider} Provider instance
 */
export function getProvider(providerName, config = {}) {
  const name = providerName?.toLowerCase() || 'claude';

  if (!providers[name]) {
    throw new Error(`Unknown provider: ${name}. Available providers: ${Object.keys(providers).join(', ')}`);
  }

  // Check cache
  const cacheKey = `${name}:${JSON.stringify(config)}`;
  if (providerInstances.has(cacheKey)) {
    return providerInstances.get(cacheKey);
  }

  // Create new instance
  const ProviderClass = providers[name];
  const instance = new ProviderClass(config);
  providerInstances.set(cacheKey, instance);

  return instance;
}

/**
 * Get list of available provider names
 * @returns {string[]}
 */
export function getAvailableProviders() {
  return Array.from(providerStatuses.entries())
    .filter(([, status]) => status.available)
    .map(([name]) => name);
}

export function getProviderStatuses() {
  return Object.fromEntries(
    Object.keys(providers).map((name) => [name, providerStatuses.get(name) || { available: true, message: null }])
  );
}

function setProviderStatus(name, status) {
  providerStatuses.set(name, {
    available: status?.available !== false,
    message: status?.message || null
  });
}

/**
 * Register a custom provider
 * @param {string} name - Provider name
 * @param {typeof BaseProvider} ProviderClass - Provider class
 */
export function registerProvider(name, ProviderClass) {
  providers[name.toLowerCase()] = ProviderClass;
}

/**
 * Clear provider instance cache
 */
export async function clearProviderCache() {
  for (const instance of providerInstances.values()) {
    if (instance.cleanup) {
      await instance.cleanup();
    }
  }
  providerInstances.clear();
}

export async function initializeProviders() {
  console.log('[Providers] Initializing providers...');
  setProviderStatus('claude', { available: true, message: null });

  try {
    const opencodeProvider = getProvider('opencode');
    await opencodeProvider.initialize();
    setProviderStatus('opencode', opencodeProvider.getStatus());
    console.log('[Providers] Opencode provider initialized');
  } catch (error) {
    const opencodeProvider = getProvider('opencode');
    setProviderStatus('opencode', opencodeProvider.getStatus());
    console.error('[Providers] Error initializing providers:', error.message);
  }
}

// Export classes for direct use
export { ClaudeProvider } from './claude-provider.js';
export { OpencodeProvider } from './opencode-provider.js';
export { BaseProvider } from './base-provider.js';
