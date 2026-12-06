import { useState } from 'react';
import type { GeneratedImage } from '@/lib/types';
import { ImageTile } from './ImageTile';
import { ShareDialog } from './ShareDialog';
import { cn } from '@/lib/cn';

/** Column-balanced masonry via CSS columns so varied aspect ratios pack tightly. */
export function GalleryGrid({
  images,
  className,
}: {
  images: GeneratedImage[];
  className?: string;
}) {
  const [sharing, setSharing] = useState<GeneratedImage | null>(null);

  return (
    <>
      <div
        className={cn(
          'columns-2 gap-4 [column-fill:_balance] sm:columns-3 lg:columns-4 xl:columns-5',
          className,
        )}
      >
        {images.map((img) => (
          <div key={img.id} className="mb-4 break-inside-avoid">
            <ImageTile image={img} onShare={setSharing} />
          </div>
        ))}
      </div>
      <ShareDialog image={sharing} onOpenChange={(o) => !o && setSharing(null)} />
    </>
  );
}
