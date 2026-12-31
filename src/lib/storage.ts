import { api } from './api'

/**
 * Upload an image and return its address on this site (/files/…, forwarded to the public
 * `uploads` bucket on Neon). The server signs one upload of exactly this type and size, and
 * the browser sends the file straight to the bucket. The path is namespaced by showcase so
 * the bucket stays browsable; a timestamp avoids stale cached copies on re-upload.
 */
export async function uploadImage(file: File, folder: string, name: string): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'png'
  const path = `${folder}/${name}-${Date.now()}.${ext}`
  const { upload, headers, url } = await api<{ upload: string; headers: Record<string, string>; url: string }>('POST', 'uploads', {
    path,
    type: file.type,
    size: file.size,
  })
  const res = await fetch(upload, { method: 'PUT', headers, body: file })
  if (!res.ok) throw new Error(`the upload failed (${res.status})`)
  return url
}
