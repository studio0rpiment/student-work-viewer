import { AwsClient } from 'aws4fetch'

const encode = (path: string) =>
  path
    .split('/')
    .map((s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`))
    .join('/')

/** An address that reads or writes one file in a Neon storage bucket for `seconds`. */
export async function sign(method: 'GET' | 'PUT', bucket: string, path: string, seconds: number, headers: Record<string, string> = {}): Promise<string> {
  const { S3_ENDPOINT, S3_REGION, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } = process.env
  if (!S3_ENDPOINT || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY) throw new Error('File storage is not configured')
  const s3 = new AwsClient({ accessKeyId: S3_ACCESS_KEY_ID, secretAccessKey: S3_SECRET_ACCESS_KEY, region: S3_REGION || 'us-east-1', service: 's3' })
  const url = `${S3_ENDPOINT}/${bucket}/${encode(path)}?X-Amz-Expires=${seconds}`
  // allHeaders: the upload must have exactly the type and length that were allowed.
  return (await s3.sign(url, { method, headers, aws: { signQuery: true, allHeaders: true } })).url
}
