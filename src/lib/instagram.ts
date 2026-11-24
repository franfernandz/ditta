export interface InstagramPost {
  id: string;
  caption?: string;
  media_url: string;
  permalink: string;
  thumbnail_url?: string;
  media_type: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
}

export async function fetchInstagramFeed(
  token: string | null,
): Promise<InstagramPost[]> {
  if (!token) return [];

  try {
    const response = await fetch(
      `https://graph.instagram.com/me/media?fields=id,caption,media_url,permalink,thumbnail_url,media_type&limit=9&access_token=${encodeURIComponent(token)}`,
      { next: { revalidate: 3600 } },
    );

    if (!response.ok) {
      console.error("Instagram feed error", await response.text());
      return [];
    }

    const data = (await response.json()) as { data?: InstagramPost[] };
    return data.data?.slice(0, 9) ?? [];
  } catch (error) {
    console.error("Instagram feed exception", error);
    return [];
  }
}
