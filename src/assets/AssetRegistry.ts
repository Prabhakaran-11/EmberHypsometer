import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../utils/constants';
import { createProceduralTextureSet, ProceduralTextureSet } from './ProceduralTextures';

export interface AssetManifestEntry {
  id: string;
  category: 'texture' | 'audio' | 'data';
  description: string;
  loaded: boolean;
}

export class AssetRegistry {
  private textures: ProceduralTextureSet | null = null;
  private manifest: Map<string, AssetManifestEntry> = new Map();

  public initialize(): void {
    if (typeof document !== 'undefined' && !this.textures) {
      this.textures = createProceduralTextureSet(LOGICAL_WIDTH, LOGICAL_HEIGHT);
      this.manifest.set('forge-stone-wall', {
        id: 'forge-stone-wall',
        category: 'texture',
        description: 'Procedural weathered ash-grey stone masonry backdrop',
        loaded: true,
      });
      this.manifest.set('forge-timber-grain', {
        id: 'forge-timber-grain',
        category: 'texture',
        description: 'Procedural dark oak beam grain pattern',
        loaded: true,
      });
      this.manifest.set('forge-iron-plate', {
        id: 'forge-iron-plate',
        category: 'texture',
        description: 'Procedural brushed weathered iron plate pattern',
        loaded: true,
      });
    }
  }

  public getTextures(): ProceduralTextureSet | null {
    return this.textures;
  }

  public getManifest(): AssetManifestEntry[] {
    return Array.from(this.manifest.values());
  }

  public dispose(): void {
    this.textures = null;
    this.manifest.clear();
  }
}
