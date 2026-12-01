import Link from 'next/link';
import { formatArchiveDate } from '@/lib/archive/format';
import type { PhotoRow, PlaceRow } from '@/lib/archive/connections';
import { PhotoImage } from './PhotoImage';
import { StatusTag } from './StatusTag';

export function PhotoSheet({
  photos,
  placesById,
  variant = 'editorial',
}: {
  photos: PhotoRow[];
  placesById?: Map<string, PlaceRow>;
  variant?: 'editorial' | 'compact';
}) {
  if (photos.length === 0) {
    return <p className="secondary">No photographs are connected here yet.</p>;
  }

  return (
    <div className={variant === 'editorial' ? 'contact-sheet' : 'contact-sheet contact-sheet-compact'}>
      {photos.map((photo, index) => {
        const place = photo.place_id ? placesById?.get(photo.place_id) : undefined;
        const isFeaturePlate = variant === 'editorial' && (index === 0 || index % 5 === 0);
        const plateCode = `PLATE ${String(index + 1).padStart(2, '0')}`;

        return (
          <figure
            key={photo.id}
            className={isFeaturePlate ? 'contact-plate contact-plate-lead' : 'contact-plate'}
          >
            <div className="plate-head">
              <span className="annotation">{plateCode}</span>
              <StatusTag status={photo.status} />
            </div>

            <Link href={`/photographs/${photo.id}`} className="plate-link">
              <PhotoImage
                photoId={photo.id}
                alt={photo.title ?? 'Archive photograph'}
                width={photo.width}
                height={photo.height}
                variant={isFeaturePlate ? 'full' : 'thumb'}
                className="plate-img"
              />
            </Link>

            <figcaption className="plate-caption">
              <h3>
                <Link href={`/photographs/${photo.id}`}>
                  {photo.title ?? 'Untitled photograph'}
                </Link>
              </h3>
              <p className="annotation">
                {formatArchiveDate(photo.taken_on, photo.taken_precision)}
                {place ? ` / ${place.name}` : ''}
              </p>
              {photo.caption && <p className="plate-desc">{photo.caption}</p>}
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}
