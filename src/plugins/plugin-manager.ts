import * as path from 'path';
import * as fs from 'fs';
import { glob } from 'glob';
import { PluginAPI, CustomGenerator, CustomValidator, OutputAdapter } from '../types/schema';
import { Logger } from '../utils/logger';

export interface PluginLoadResult {
  name: string;
  success: boolean;
  error?: string;
}

export class PluginManager {
  private logger: Logger;
  private plugins: Map<string, any>;
  private generators: Map<string, CustomGenerator>;
  private validators: Map<string, CustomValidator>;
  private outputAdapters: Map<string, OutputAdapter>;

  constructor(logger?: Logger) {
    this.logger = logger || new Logger();
    this.plugins = new Map();
    this.generators = new Map();
    this.validators = new Map();
    this.outputAdapters = new Map();
  }

  private createPluginAPI(): PluginAPI {
    return {
      registerGenerator: (name: string, generator: CustomGenerator) => {
        this.generators.set(name, generator);
        this.logger.debug(`Plugin registered generator: ${name}`);
      },
      registerValidator: (name: string, validator: CustomValidator) => {
        this.validators.set(name, validator);
        this.logger.debug(`Plugin registered validator: ${name}`);
      },
      registerOutputAdapter: (name: string, adapter: OutputAdapter) => {
        this.outputAdapters.set(name, adapter);
        this.logger.debug(`Plugin registered output adapter: ${name}`);
      },
      getGenerators: () => Object.fromEntries(this.generators),
      log: (message: string, level: 'info' | 'warn' | 'error' = 'info') => {
        if (level === 'error') {
          this.logger.error(`[Plugin] ${message}`);
        } else if (level === 'warn') {
          this.logger.warn(`[Plugin] ${message}`);
        } else {
          this.logger.info(`[Plugin] ${message}`);
        }
      },
    };
  }

  async loadFromPath(pluginPath: string): Promise<PluginLoadResult> {
    const name = path.basename(pluginPath);

    try {
      this.logger.info(`Loading plugin from: ${pluginPath}`);

      if (!fs.existsSync(pluginPath)) {
        throw new Error(`Plugin path does not exist: ${pluginPath}`);
      }

      const plugin = require(pluginPath);

      if (typeof plugin === 'function') {
        const api = this.createPluginAPI();
        await Promise.resolve(plugin(api));
      } else if (plugin && typeof plugin.default === 'function') {
        const api = this.createPluginAPI();
        await Promise.resolve(plugin.default(api));
      } else if (plugin && typeof plugin.load === 'function') {
        const api = this.createPluginAPI();
        await Promise.resolve(plugin.load(api));
      } else {
        throw new Error('Plugin must export a function or have a default export function or load method');
      }

      this.plugins.set(name, plugin);
      this.logger.info(`Plugin loaded successfully: ${name}`);

      return { name, success: true };
    } catch (error: any) {
      this.logger.error(`Failed to load plugin "${name}": ${error.message}`);
      return { name, success: false, error: error.message };
    }
  }

  async loadFromNodeModules(packageName: string): Promise<PluginLoadResult> {
    try {
      this.logger.info(`Loading plugin from npm: ${packageName}`);

      const pluginPath = require.resolve(packageName);
      return await this.loadFromPath(pluginPath);
    } catch (error: any) {
      this.logger.error(`Failed to load plugin "${packageName}": ${error.message}`);
      return { name: packageName, success: false, error: error.message };
    }
  }

  async loadFromDirectory(directory: string, pattern: string = 'mockforge*.js'): Promise<PluginLoadResult[]> {
    const results: PluginLoadResult[] = [];

    const files = await glob(pattern, {
      cwd: directory,
      absolute: true,
    });

    for (const file of files) {
      const result = await this.loadFromPath(file);
      results.push(result);
    }

    return results;
  }

  async loadFromConfig(plugins: { name?: string; path?: string; enabled?: boolean }[]): Promise<PluginLoadResult[]> {
    const results: PluginLoadResult[] = [];

    for (const plugin of plugins) {
      if (plugin.enabled === false) {
        continue;
      }

      let result: PluginLoadResult;

      if (plugin.path) {
        result = await this.loadFromPath(plugin.path);
      } else if (plugin.name) {
        result = await this.loadFromNodeModules(plugin.name);
      } else {
        result = { name: 'unknown', success: false, error: 'Plugin must have either name or path' };
      }

      results.push(result);
    }

    return results;
  }

  getGenerator(name: string): CustomGenerator | undefined {
    return this.generators.get(name);
  }

  getValidator(name: string): CustomValidator | undefined {
    return this.validators.get(name);
  }

  getOutputAdapter(name: string): OutputAdapter | undefined {
    return this.outputAdapters.get(name);
  }

  getAllGenerators(): Map<string, CustomGenerator> {
    return this.generators;
  }

  getAllValidators(): Map<string, CustomValidator> {
    return this.validators;
  }

  getAllOutputAdapters(): Map<string, OutputAdapter> {
    return this.outputAdapters;
  }

  getLoadedPlugins(): string[] {
    return Array.from(this.plugins.keys());
  }

  clear(): void {
    this.plugins.clear();
    this.generators.clear();
    this.validators.clear();
    this.outputAdapters.clear();
    this.logger.info('Plugin manager cleared');
  }
}

export default PluginManager;
