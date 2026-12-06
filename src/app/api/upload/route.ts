import { NextResponse } from 'next/server';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { r2Client, isR2Configured } from '@/lib/r2';
import { auth } from '@/auth';

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const { filename, contentType } = await request.json();

  if (!isR2Configured()) {
    return NextResponse.json({
      mode: 'local',
      message: 'Cloudflare R2 no configurado aún; usando almacenamiento optimizado local.',
    });
  }

  const cleanName = String(filename || 'logo.png').replace(/[^a-zA-Z0-9.-]/g, '_');
  const key = `logos/${Date.now()}-${cleanName}`;

  const command = new PutObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME!,
    Key: key,
    ContentType: contentType || 'image/png',
  });

  const signedUrl = await getSignedUrl(r2Client, command, { expiresIn: 300 });
  const publicUrl = `${process.env.R2_PUBLIC_URL}/${key}`;

  return NextResponse.json({ mode: 'r2', signedUrl, publicUrl });
}
