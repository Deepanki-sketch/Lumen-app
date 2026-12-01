import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getContext } from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/server';

const Uuid = z.string().uuid();

function contentTypeFromPath(path: string, blobType?: string): string {
  if (blobType && blobType.startsWith('image/')) return blobType;
  const lower = path.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const ctx = await getContext();
  if (!ctx) {
    return new NextResponse('Authentication required.', {
      status: 401,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  const { id } = await context.params;
  if (!Uuid.safeParse(id).success) {
    return new NextResponse('Not found.', {
      status: 404,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  const supabase = await createClient();
  const { data: moment } = await supabase
    .from('moments')
    .select('id, photo_path')
    .eq('id', id)
    .eq('archive_id', ctx.archiveId)
    .maybeSingle();

  if (!moment?.photo_path) {
    return new NextResponse('Not found.', {
      status: 404,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  const wantThumb = request.nextUrl.searchParams.get('variant') === 'thumb';
  const thumbPath = moment.photo_path.replace(/\.[^.]+$/, '_thumb.jpg');

  let blob: Blob | null = null;
  let servedPath = moment.photo_path;

  if (wantThumb) {
    const t = await supabase.storage.from('archive-media').download(thumbPath);
    if (!t.error && t.data) {
      blob = t.data;
      servedPath = thumbPath;
    }
  }

  if (!blob) {
    const orig = await supabase.storage.from('archive-media').download(moment.photo_path);
    if (orig.error || !orig.data) {
      return new NextResponse('Moment photograph missing.', {
        status: 404,
        headers: { 'Cache-Control': 'no-store' },
      });
    }
    blob = orig.data;
  }

  return new NextResponse(await blob.arrayBuffer(), {
    status: 200,
    headers: {
      'Content-Type': contentTypeFromPath(servedPath, blob.type),
      'Cache-Control': 'private, max-age=300, no-transform',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
