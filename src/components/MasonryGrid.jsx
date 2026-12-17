import { thumbUrl, fallbackFileImage } from '../utils/drive.js';

function aspect(file) {
  const m = file.imageMediaMetadata;
  if (!m || !m.width || !m.height) return undefined;
  const rotated = m.rotation === 1 || m.rotation === 3;
  return rotated ? `${m.height} / ${m.width}` : `${m.width} / ${m.height}`;
}

export default function MasonryGrid({ images, onOpen }) {
  return (
    <div className="columns-2 gap-2 md:columns-3 md:gap-3 lg:columns-4">
      {images.map((file, i) => (
        <button
          key={file.id}
          onClick={() => onOpen(i)}
          className="mb-2 block w-full break-inside-avoid overflow-hidden rounded-md bg-cocoa-800 md:mb-3"
          style={{ aspectRatio: aspect(file) }}
        >
          <img
            src={thumbUrl(file, 600)}
            alt={file.name}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition duration-500 hover:scale-[1.03]"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = fallbackFileImage(file.id, 600);
            }}
          />
        </button>
      ))}
    </div>
  );
}
