import { NextResponse } from "next/server";
import { isAuthorizedAdmin } from "@/lib/auth/admin-auth";
import { getServerBlogPosts, saveServerBlogPosts } from "@/lib/blog/posts-store";
import type { GeneratedBlogDraft } from "@/app/api/ai/generate-blog/route";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const wantAdmin = searchParams.get("admin") === "1";
    const slug = searchParams.get("slug");
    const isAdmin = wantAdmin && isAuthorizedAdmin(req);

    const allPosts = await getServerBlogPosts();
    const visiblePosts = isAdmin
      ? allPosts
      : allPosts.filter((p) => p.status === "published");

    if (slug) {
      const match = visiblePosts.find((p) => p.slug === slug);
      return NextResponse.json({
        success: Boolean(match),
        post: match || null,
      });
    }

    return NextResponse.json({
      success: true,
      posts: visiblePosts,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load blog posts.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json(
      { success: false, error: "Unauthorized: Staff authentication required." },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      posts?: GeneratedBlogDraft[];
      post?: GeneratedBlogDraft;
    };

    if (Array.isArray(body.posts)) {
      const saved = await saveServerBlogPosts(body.posts);
      return NextResponse.json({ success: true, posts: saved });
    }

    if (body.post && body.post.id) {
      const existing = await getServerBlogPosts();
      const filtered = existing.filter((p) => p.id !== body.post!.id);
      const saved = await saveServerBlogPosts([body.post, ...filtered]);
      return NextResponse.json({ success: true, posts: saved });
    }

    return NextResponse.json(
      { success: false, error: "Invalid payload: expected posts array or post object." },
      { status: 400 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save blog posts.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
