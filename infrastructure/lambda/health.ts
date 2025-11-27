import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { withErrorHandling, successResponse } from './middleware';

async function healthCheckHandler(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  return successResponse({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    tables: {
      userTable: process.env.USER_TABLE_NAME,
      postTable: process.env.POST_TABLE_NAME,
      commentTable: process.env.COMMENT_TABLE_NAME,
      likeTable: process.env.LIKE_TABLE_NAME,
    },
  });
}

export const handler = withErrorHandling(healthCheckHandler);
