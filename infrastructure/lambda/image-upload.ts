import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  withErrorHandling,
  successResponse,
  errorResponse,
  getUserIdFromEvent,
  ValidationError,
} from './middleware';
import { randomUUID } from 'crypto';

const s3Client = new S3Client({});
const BUCKET_NAME = process.env.IMAGE_BUCKET_NAME!;
const URL_EXPIRATION = 3600; // 1 hour

async function imageUploadHandler(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  const userId = getUserIdFromEvent(event);

  // POST /images/upload - Generate presigned URL for upload
  if (event.httpMethod === 'POST' && event.path.includes('/upload')) {
    return handleUploadRequest(event, userId);
  }

  // GET /images/url - Generate presigned URL for download
  if (event.httpMethod === 'GET' && event.path.includes('/url')) {
    return handleGetUrlRequest(event);
  }

  return errorResponse('INVALID_METHOD', 'Method not allowed', 405);
}

async function handleUploadRequest(
  event: APIGatewayProxyEvent,
  userId: string
): Promise<APIGatewayProxyResult> {
  const body = JSON.parse(event.body || '{}');
  const { fileName, contentType } = body;

  if (!fileName || !contentType) {
    throw new ValidationError('fileName and contentType are required');
  }

  // Validate content type
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  if (!allowedTypes.includes(contentType)) {
    throw new ValidationError(
      'Invalid content type. Only JPEG, PNG, GIF, and WebP are allowed'
    );
  }

  // Generate unique file name
  const fileExtension = fileName.split('.').pop();
  const uniqueFileName = `${userId}/${randomUUID()}.${fileExtension}`;

  // Generate presigned URL for upload
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: uniqueFileName,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(s3Client, command, {
    expiresIn: URL_EXPIRATION,
  });

  return successResponse({
    uploadUrl,
    imageKey: uniqueFileName,
    imageUrl: `https://${BUCKET_NAME}.s3.amazonaws.com/${uniqueFileName}`,
    expiresIn: URL_EXPIRATION,
  });
}

async function handleGetUrlRequest(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  const imageKey = event.queryStringParameters?.key;

  if (!imageKey) {
    throw new ValidationError('key parameter is required');
  }

  // Generate presigned URL for download
  const command = new GetObjectCommand({
    Bucket: BUCKET_NAME,
    Key: imageKey,
  });

  const downloadUrl = await getSignedUrl(s3Client, command, {
    expiresIn: URL_EXPIRATION,
  });

  return successResponse({
    downloadUrl,
    expiresIn: URL_EXPIRATION,
  });
}

export const handler = withErrorHandling(imageUploadHandler);
