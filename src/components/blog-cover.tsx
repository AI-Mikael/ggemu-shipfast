import { useState, type ComponentProps } from 'react'

export function BlogCover({ src, alt, ...props }: ComponentProps<'img'> & { src: string }) {
  const [failed, setFailed] = useState('')
  const cover = src.startsWith('https://pbs.twimg.com/media/')
    ? '/api/share-image?url=' + encodeURIComponent(src)
    : src
  const fallback = failed === cover
  return (
    <img
      {...props}
      alt={alt}
      src={fallback ? '/og.png' : cover}
      onError={fallback ? undefined : () => setFailed(cover)}
      ref={img => {
        if (img && !fallback && img.complete && !img.naturalWidth) setFailed(cover)
      }}
    />
  )
}
