import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { Severity } from '../diff/types.js';

export interface SoroShieldConfig {
  ignoreFunctions?: string[];
  ignoreTypes?: string[];
  ruleOverrides?: Record<string, Severity>;
}

const DEFAULT_CONFIG_FILE = '.soroshieldrc.json';

/**
 * Loads `.soroshieldrc.json` from an explicit path or the current working directory.
 * Returns an empty config if no file is found.
 */
export async function loadConfig(configPath?: string): Promise<SoroShieldConfig> {
  const targetPath = configPath
    ? resolve(configPath)
    : resolve(process.cwd(), DEFAULT_CONFIG_FILE);

  if (!existsSync(targetPath)) {
    if (configPath) {
      throw new Error(`Config file not found: ${targetPath}`);
    }
    return {};
  }

  const raw = await readFile(targetPath, 'utf8');
  try {
    return JSON.parse(raw) as SoroShieldConfig;
  } catch (err) {
    throw new Error(
      `Invalid JSON in config file ${targetPath}: ${err instanceof Error ? err.message : String(err)}`
    );
  }
}
