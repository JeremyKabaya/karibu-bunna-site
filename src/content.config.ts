import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

// Cafe menu: one file per dish or drink (edited in Pages CMS).
const menu = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/menu' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      amharic: z.string().optional(),
      category: z.string(),
      price: z.number().nonnegative(),
      description: z.string().default(''),
      image: image().optional(),
      imageAlt: z.string().optional(),
      // Which part of the photo to keep when it is cropped to the standard 4:3 shape.
      imageFocus: z.enum(['auto', 'center', 'top', 'bottom', 'left', 'right']).default('auto'),
      // Show this dish in the home page carousel (needs a photo).
      featured: z.boolean().default(false),
      tags: z.array(z.string()).default([]),
      available: z.boolean().default(true),
      order: z.number().default(100),
    }),
});

// Roasted coffee to take home (also feeds the "Lots from the highlands" slider).
const coffee = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/coffee' }),
  schema: ({ image }) =>
    z.object({
      origin: z.string(),
      lotName: z.string().default('[LOT NAME]'),
      region: z.string().default('[REGION · FARM OR WASHING STATION]'),
      altitude: z.string().default('[METRES ABOVE SEA LEVEL]'),
      process: z.string().default('[WASHED · NATURAL · HONEY]'),
      notes: z.string().default('[TASTING NOTES]'),
      harvest: z.string().default('[HARVEST YEAR]'),
      tile: z.enum(['sun', 'rows', 'leaf', 'bean']).default('sun'),
      color: z.string().default('#F47B33'),
      ink: z.string().default('#4A0F2E'),
      image: image().optional(),
      sizes: z.array(z.object({ label: z.string(), grams: z.number(), price: z.number().nonnegative() })).min(1),
      grinds: z.array(z.string()).default(['Whole bean', 'Jebena (fine)', 'Espresso', 'Filter / V60', 'French press']),
      available: z.boolean().default(true),
      order: z.number().default(100),
    }),
});

export const collections = { menu, coffee };
