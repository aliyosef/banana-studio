import * as Joi from 'joi';

export interface AppConfig {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  jwt: {
    accessSecret: string;
    refreshSecret: string;
    accessTtl: string;
    refreshTtl: string;
  };
  encryptionKey: string;
  webOrigin: string;
  /** Proxy hops to trust for client IP resolution (0 = direct exposure). */
  trustProxy: number;
  storageDir: string;
  /** Public origin of this API, used to build absolute URLs for generated images. */
  publicUrl: string;
  nanoBanana: { endpoint: string; apiKey: string };
}

/**
 * Values shipped in .env.example. They are public, so a config that still
 * contains one is refused at boot rather than silently trusted.
 */
const PLACEHOLDER_SECRETS = [
  'generate-me-64-hex-chars',
  'change-me',
  'changeme',
  'secret',
];

export const validationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().default(4000),
  DATABASE_URL: Joi.string().required(),
  // 32+ chars, and the .env.example placeholders are rejected by name so an
  // operator who copies the file without editing it cannot boot with secrets
  // that are public in this repository.
  JWT_ACCESS_SECRET: Joi.string().min(32).invalid(...PLACEHOLDER_SECRETS).required().messages({
    'any.invalid': 'JWT_ACCESS_SECRET is still the example placeholder — generate a real value',
  }),
  JWT_REFRESH_SECRET: Joi.string()
    .min(32)
    .invalid(...PLACEHOLDER_SECRETS)
    .disallow(Joi.ref('JWT_ACCESS_SECRET'))
    .required()
    .messages({
      'any.invalid': 'JWT_REFRESH_SECRET must be a real value, different from JWT_ACCESS_SECRET',
    }),
  JWT_ACCESS_TTL: Joi.string().default('900s'),
  JWT_REFRESH_TTL: Joi.string().default('30d'),
  ENCRYPTION_KEY: Joi.string().length(64).hex().required(),
  WEB_ORIGIN: Joi.string().default('http://localhost:5173'),
  // Number of proxy hops in front of the API. Behind nginx or Caddy this must
  // be set, or Express sees the proxy's IP for every client and the per-IP rate
  // limits collapse into one shared bucket that any single client can exhaust.
  TRUST_PROXY: Joi.number().integer().min(0).max(10).default(0),
  STORAGE_DIR: Joi.string().default('./storage'),
  PUBLIC_URL: Joi.string().default('http://localhost:4000'),
  NANO_BANANA_ENDPOINT: Joi.string().default('https://generativelanguage.googleapis.com/v1beta'),
  NANO_BANANA_API_KEY: Joi.string().allow('').default(''),
});

export const configuration = (): AppConfig => ({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '4000', 10),
  databaseUrl: process.env.DATABASE_URL!,
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET!,
    refreshSecret: process.env.JWT_REFRESH_SECRET!,
    accessTtl: process.env.JWT_ACCESS_TTL ?? '900s',
    refreshTtl: process.env.JWT_REFRESH_TTL ?? '30d',
  },
  encryptionKey: process.env.ENCRYPTION_KEY!,
  webOrigin: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
  trustProxy: parseInt(process.env.TRUST_PROXY ?? '0', 10),
  storageDir: process.env.STORAGE_DIR ?? './storage',
  publicUrl: process.env.PUBLIC_URL ?? 'http://localhost:4000',
  nanoBanana: {
    endpoint: process.env.NANO_BANANA_ENDPOINT ?? 'https://generativelanguage.googleapis.com/v1beta',
    apiKey: process.env.NANO_BANANA_API_KEY ?? '',
  },
});
