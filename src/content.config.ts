import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    category: z.enum(['pingce', 'tuijian', 'kehuduan', 'zhishi']),
    categoryLabel: z.string(),
    pubDate: z.string(),
    updatedDate: z.string().optional(),
    brandSlug: z.string().optional(),
    featured: z.boolean().default(false),
    readingTime: z.string().default('6 分钟'),
    summaryPoints: z.array(z.string()).default([]),
    relatedSlugs: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
  }),
});

export const collections = { articles };
