import { NextResponse } from 'next/server';
import { getAllPosts } from '@/lib/blog/posts';
import { buildBlogPostUrl } from '@/lib/blog/url';
import { SITE_CONFIG } from '@/lib/seo';
import { pickLatestDate } from '@/lib/seo/date-utils';

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, char => {
    switch (char) {
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '&':
        return '&amp;';
      case "'":
        return '&apos;';
      case '"':
        return '&quot;';
      default:
        return char;
    }
  });
}

function escapeCdata(value: string): string {
  return value.replaceAll(']]>', ']]]]><![CDATA[>');
}

/**
 * RSS 피드 생성
 * /rss.xml 경로로 접근 가능
 */
export async function GET() {
  const posts = getAllPosts();

  const rssItems = posts
    .map(post => {
      const postUrl = buildBlogPostUrl(SITE_CONFIG.url, {
        categorySlug: post.categorySlug,
        slug: post.slug,
      });
      const pubDate = new Date(post.date).toUTCString();

      return `
    <item>
      <title><![CDATA[${escapeCdata(post.title)}]]></title>
      <description><![CDATA[${escapeCdata(post.excerpt)}]]></description>
      <link>${escapeXml(postUrl)}</link>
      <guid isPermaLink="true">${escapeXml(postUrl)}</guid>
      <pubDate>${pubDate}</pubDate>
      <author>wnsdyd21@gmail.com (${escapeXml(post.author)})</author>
      ${post.tags.map(tag => `<category>${escapeXml(tag)}</category>`).join('\n      ')}
    </item>`;
    })
    .join('\n');

  const latestPostChangeDate = pickLatestDate(
    posts.map(post => post.updatedAt ?? post.date)
  );
  const lastBuildDate = latestPostChangeDate
    ? new Date(latestPostChangeDate).toUTCString()
    : new Date().toUTCString();

  const rssFeed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_CONFIG.name)}</title>
    <description>${escapeXml(SITE_CONFIG.description)}</description>
    <link>${escapeXml(SITE_CONFIG.url)}</link>
    <language>ko</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${escapeXml(`${SITE_CONFIG.url}/rss.xml`)}" rel="self" type="application/rss+xml" />
    ${rssItems}
  </channel>
</rss>`;

  return new NextResponse(rssFeed, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
