import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';

export async function GET(context: APIContext) {
  const articles = await getCollection('articles');
  return rss({
    title: '魔法梯子 — 梯子推荐与机场评测',
    description: '面向中文用户的机场评测、套餐对比、客户端教程与网络知识指南。',
    site: context.site ?? 'https://mofatizi.top',
    items: articles.map((post) => ({
      title: post.data.title,
      pubDate: new Date(post.data.pubDate),
      description: post.data.description,
      link: `/wenzhang/${post.id}/`,
    })),
    customData: '<language>zh-cn</language>',
  });
}
