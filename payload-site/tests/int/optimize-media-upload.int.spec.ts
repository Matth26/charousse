import { Buffer } from 'node:buffer'

import { describe, expect, it, vi } from 'vitest'

import {
  cloudflareOutputMimeType,
  optimizedMediaFilename,
  optimizeFileWithCloudflare,
} from '../../src/hooks/optimize-media-upload'

describe('Cloudflare media upload optimization', () => {
  it('keeps transparency-capable formats and normalizes photos to JPEG', () => {
    expect(cloudflareOutputMimeType('image/jpeg')).toBe('image/jpeg')
    expect(cloudflareOutputMimeType('image/png')).toBe('image/png')
    expect(cloudflareOutputMimeType('image/webp')).toBe('image/webp')
  })

  it('uses an extension matching the optimized MIME type', () => {
    expect(optimizedMediaFilename('photo.JPEG', 'image/jpeg')).toBe('photo.jpg')
    expect(optimizedMediaFilename('logo.source.png', 'image/png')).toBe('logo.source.png')
  })

  it('replaces the Payload file with the Cloudflare Images output', async () => {
    const output = vi.fn().mockResolvedValue({
      response: () => new Response(new Uint8Array([4, 5, 6]), { status: 200 }),
    })
    const transform = vi.fn().mockReturnValue({ output })
    const input = vi.fn().mockReturnValue({ transform })

    const optimized = await optimizeFileWithCloudflare(
      {
        data: Buffer.from([1, 2, 3]),
        mimetype: 'image/jpeg',
        name: 'grande-photo.jpeg',
        size: 3,
      },
      { input } as unknown as ImagesBinding,
    )

    expect(input).toHaveBeenCalledOnce()
    expect(transform).toHaveBeenCalledWith({
      fit: 'scale-down',
      height: 2400,
      width: 2400,
    })
    expect(output).toHaveBeenCalledWith({ format: 'image/jpeg', quality: 82 })
    expect(optimized).toMatchObject({
      data: Buffer.from([4, 5, 6]),
      mimetype: 'image/jpeg',
      name: 'grande-photo.jpg',
      size: 3,
    })
  })

  it('preserves PNG output without applying a lossy quality option', async () => {
    const output = vi.fn().mockResolvedValue({
      response: () => new Response(new Uint8Array([7]), { status: 200 }),
    })
    const transform = vi.fn().mockReturnValue({ output })

    await optimizeFileWithCloudflare(
      {
        data: Buffer.from([1]),
        mimetype: 'image/png',
        name: 'logo.png',
        size: 1,
      },
      { input: vi.fn().mockReturnValue({ transform }) } as unknown as ImagesBinding,
    )

    expect(output).toHaveBeenCalledWith({ format: 'image/png' })
  })

  it('rejects the upload when Cloudflare Images cannot transform it', async () => {
    const output = vi.fn().mockResolvedValue({
      response: () => new Response(null, { status: 415 }),
    })
    const transform = vi.fn().mockReturnValue({ output })

    await expect(
      optimizeFileWithCloudflare(
        {
          data: Buffer.from([1]),
          mimetype: 'image/jpeg',
          name: 'photo.jpg',
          size: 1,
        },
        { input: vi.fn().mockReturnValue({ transform }) } as unknown as ImagesBinding,
      ),
    ).rejects.toThrow("Cloudflare n'a pas pu optimiser cette image")
  })
})
