export const PHOTO_MAX_EDGE = 1200
export const PHOTO_START_QUALITY = 0.82
export const PHOTO_MIN_QUALITY = 0.45

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not read that image.'))
    img.src = url
  })
}

/**
 * Shrinks a picked phone photo to a paper-sized JPEG data URL (longest edge
 * 1200px) and reports its aspect ratio. Runs fully on the device.
 */
export async function readPhotoFile(
  file: File,
  maxDataUrlLength: number,
): Promise<{ dataUrl: string; aspect: number }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('That file is not a picture.')
  }
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await loadImage(objectUrl)
    const naturalW = img.naturalWidth
    const naturalH = img.naturalHeight
    if (!naturalW || !naturalH) throw new Error('That picture was empty.')
    const scale = Math.min(1, PHOTO_MAX_EDGE / Math.max(naturalW, naturalH))
    const width = Math.max(1, Math.round(naturalW * scale))
    const height = Math.max(1, Math.round(naturalH * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Could not prepare that picture.')
    ctx.fillStyle = '#FFFDF6'
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(img, 0, 0, width, height)

    for (
      let quality = PHOTO_START_QUALITY;
      quality >= PHOTO_MIN_QUALITY;
      quality -= 0.09
    ) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality)
      if (dataUrl.length <= maxDataUrlLength) {
        return { dataUrl, aspect: width / height }
      }
    }
    throw new Error('That picture is too detailed to fit — try a smaller one.')
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
