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
  const { data: photo, error } = await supabase
    .from('photos')
    .select('id, storage_path')
    .eq('id', id)
    .eq('archive_id', ctx.archiveId)
    .maybeSingle();

  if (error || !photo) {
    return new NextResponse('Not found.', {
      status: 404,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  const wantThumb = request.nextUrl.searchParams.get('variant') === 'thumb';
  const thumbPath = `${ctx.archiveId}/thumbs/${photo.id}.jpg`;

  let blob: Blob | null = null;
  let servedPath = photo.storage_path;

  if (wantThumb) {
    const thumbRes = await supabase.storage.from('archive-media').download(thumbPath);
    if (!thumbRes.error && thumbRes.data) {
      blob = thumbRes.data;
      servedPath = thumbPath;
    }
  }

  if (!blob) {
    const fullRes = await supabase.storage.from('archive-media').download(photo.storage_path);
    if (fullRes.error || !fullRes.data) {
      return new NextResponse('Photograph file missing.', {
        status: 404,
        headers: { 'Cache-Control': 'no-store' },
      });
    }
    blob = fullRes.data;
  }

  const buffer = await blob.arrayBuffer();
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      'Content-Type': contentTypeFromPath(servedPath, blob.type),
      'Cache-Control': 'private, max-age=300, no-transform',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
