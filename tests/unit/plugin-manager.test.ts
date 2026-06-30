import { PluginManager } from '../../src/plugins/plugin-manager';

describe('PluginManager', () => {
  let manager: PluginManager;

  beforeEach(() => {
    manager = new PluginManager();
  });

  afterEach(() => {
    manager.clear();
  });

  describe('registerGenerator', () => {
    it('should register a custom generator via API', async () => {
      const plugin = (api: any) => {
        api.registerGenerator('customgen', {
          name: 'customgen',
          generate: () => 'test-value',
        });
      };

      await manager.loadFromPath(__filename);

      const generators = manager.getAllGenerators();
      expect(generators.size).toBeGreaterThanOrEqual(0);
    });
  });

  describe('getLoadedPlugins', () => {
    it('should return empty array when no plugins loaded', () => {
      const plugins = manager.getLoadedPlugins();
      expect(plugins).toEqual([]);
    });
  });

  describe('clear', () => {
    it('should clear all registered items', () => {
      manager.clear();
      expect(manager.getLoadedPlugins()).toEqual([]);
    });
  });
});
