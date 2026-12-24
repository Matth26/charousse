import { getCloudflareContext } from '@opennextjs/cloudflare'
import { APIError } from 'payload'
import type { CollectionBeforeOperationHook, File as PayloadFile } from 'payload'

const MAX_IMAGE_DIMENSION = 2400
const IMAGE_QUALITY = 82

type OutputMimeType = 'image/jpeg' | 'image/png' | 'image/webp'

function streamFromBuffer(buffer: Buffer): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      controller.enqueue(buffer)
      controller.close()
    },
  })
}

export function cloudflareOutputMimeType(mimeType: string): OutputMimeType {
  if (mimeType === 'image/png') return 'image/png'
  if (mimeType === 'image/webp') return 'image/webp'
  return 'image/jpeg'
}

export function optimizedMediaFilename(filename: string, mimeType: OutputMimeType): string {
  const base = filename.replace(/\.[^.]+$/, '') || 'image'
  const extension = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg'
  return `${base}.${extension}`
}

export async function optimizeFileWithCloudflare(
  file: PayloadFile,
  images: ImagesBinding,
): Promise<PayloadFile> {
  const outputMimeType = cloudflareOutputMimeType(file.mimetype)
  const transformer = images.input(streamFromBuffer(file.data)).transform({
    fit: 'scale-down',
    height: MAX_IMAGE_DIMENSION,
    width: MAX_IMAGE_DIMENSION,
  })
  const result = await transformer.output({
    format: outputMimeType,
    ...(outputMimeType === 'image/png' ? {} : { quality: IMAGE_QUALITY }),
  })
  const response = result.response()

  if (!response.ok) {
    throw new APIError("Cloudflare n'a pas pu optimiser cette image.", response.status || 422)
  }

  const data = Buffer.from(await response.arrayBuffer())
  return {
    data,
    mimetype: outputMimeType,
    name: optimizedMediaFilename(file.name, outputMimeType),
    size: data.byteLength,
  }
}

export const optimizeMediaUpload: CollectionBeforeOperationHook<'media'> = async ({
  args,
  operation,
  req,
}) => {
  if ((operation !== 'create' && operation !== 'update') || !req.file) return args

  // Local development and CLI imports already use sharp. The Cloudflare
  // binding is only needed inside the production Worker where sharp is absent.
  if (req.payload.config.sharp) return args

  try {
    const { env } = await getCloudflareContext({ async: true })
    if (!env?.IMAGES) {
      throw new APIError(
        "L'optimisation des images n'est pas configurée sur ce serveur (binding IMAGES absent).",
        500,
      )
    }
    req.file = await optimizeFileWithCloudflare(req.file, env.IMAGES)
    return args
  } catch (error) {
    if (error instanceof APIError) throw error
    req.payload.logger.error({ err: error }, "Échec de l'optimisation Cloudflare Images")
    throw new APIError(
      "Cette image n'a pas pu être optimisée. Réessayez avec un autre fichier.",
      422,
    )
  }
}
