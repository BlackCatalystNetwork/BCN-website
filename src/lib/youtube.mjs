// Latest videos from BCN's YouTube channel, read from YouTube's public channel feed at build time.
// The site rebuilds weekly (.github/workflows/weekly-rebuild.yml), so new uploads appear on their own.
export const CHANNEL_ID = 'UC8gldfwmjSV3zVTc_AdBaRA';
export const CHANNEL_URL = 'https://www.youtube.com/@BlackCatalystNetwork';
const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;

const decode = (s) =>
  s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

// Parse YouTube's Atom feed into [{ id, title, published, url, thumbnail }], newest first.
export function parseFeed(xml, limit = 3) {
  const videos = [];
  for (const [, entry] of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const id = entry.match(/<yt:videoId>([\w-]+)<\/yt:videoId>/)?.[1];
    const title = entry.match(/<title>([\s\S]*?)<\/title>/)?.[1];
    const published = entry.match(/<published>([^<]+)<\/published>/)?.[1];
    if (!id || !title) continue;
    videos.push({
      id,
      title: decode(title.trim()),
      published: published ? new Date(published) : null,
      url: `https://www.youtube.com/watch?v=${id}`,
      thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    });
  }
  // Playlist feeds list videos in playlist order (oldest first), so sort by date to keep newest first.
  videos.sort((a, b) => (b.published?.getTime() ?? 0) - (a.published?.getTime() ?? 0));
  return videos.slice(0, limit);
}

// Never breaks the build: if YouTube can't be reached, the page shows a link to the channel instead.
// With a playlist ID it reads that playlist (e.g. the webinar recordings) instead of the whole channel.
export async function latestVideos(limit = 3, playlistId = '') {
  const url = playlistId ? `https://www.youtube.com/feeds/videos.xml?playlist_id=${playlistId}` : FEED_URL;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    return parseFeed(await res.text(), limit);
  } catch {
    return [];
  }
}
