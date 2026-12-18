import { useEffect, useState } from "react";

const FALLBACK_HALL_IMAGE = "/images/halls/fallback.svg";

export function HallImage({
  src,
  alt,
  className = "",
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
}) {
  const [imgSrc, setImgSrc] = useState<string>(src || FALLBACK_HALL_IMAGE);

  useEffect(() => {
    setImgSrc(src || FALLBACK_HALL_IMAGE);
  }, [src]);

  return (
    <img
      src={imgSrc}
      alt={alt}
      loading="lazy"
      onError={() => {
        if (imgSrc !== FALLBACK_HALL_IMAGE) {
          setImgSrc(FALLBACK_HALL_IMAGE);
        }
      }}
      className={className}
    />
  );
}
