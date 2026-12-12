import type { GurgaonSeedDataset, SocietyWithConfigs } from '../../types/explorer';

/**
 * Dynamically imports the bundled Gurgaon society seed snapshot so the main
 * landing page and happy-path `/explore` bundle stay minimal until fallback is needed.
 */
export async function loadFallbackSocieties(): Promise<SocietyWithConfigs[]> {
  const mod = await import('../../data/gurgaonSocieties.json');
  const dataset = mod.default as unknown as GurgaonSeedDataset;

  return dataset.societies.map((society) => ({
    ...society,
    configs: society.configs.map((cfg) => ({
      ...cfg,
      society_id: society.id,
    })),
  }));
}
