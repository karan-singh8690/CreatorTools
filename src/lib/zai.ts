/**
 * z-ai-web-dev-sdk helper.
 *
 * The SDK's ZAI.create() method reads a .z-ai-config file from disk,
 * which doesn't exist on Vercel (read-only filesystem). Instead of
 * writing a config file at runtime, we bypass create() entirely and
 * instantiate the ZAI class directly with our config object.
 *
 * This works because the SDK constructor is:
 *   constructor(config) { this.config = config; ... }
 */

const ZAI_CONFIG = {
  baseUrl: process.env.ZAI_BASE_URL || 'https://internal-api.z.ai/v1',
  apiKey: process.env.ZAI_API_KEY || '',
  chatId: process.env.ZAI_CHAT_ID || '',
  userId: process.env.ZAI_USER_ID || '',
  token: process.env.ZAI_TOKEN || '',
}

let zaiInstance: InstanceType<typeof import('z-ai-web-dev-sdk').default> | null = null

/**
 * Get a configured z-ai-web-dev-sdk instance.
 * Creates the instance directly with config — no config file needed.
 */
export async function getZai() {
  if (zaiInstance) return zaiInstance

  const ZAI = (await import('z-ai-web-dev-sdk')).default
  // Use the constructor directly instead of ZAI.create()
  // This completely bypasses the loadConfig() file-reading logic
  zaiInstance = new ZAI(ZAI_CONFIG)
  return zaiInstance
}
