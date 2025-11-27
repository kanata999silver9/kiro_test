// Shared TypeScript types for Lambda functions

export interface User {
  userId: string;
  email: string;
  username: string;
  slackUserId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Post {
  postId: string;
  userId: string;
  originalContent: string;
  processedContent: string;
  title: string;
  tags: string[];
  imageUrls: string[];
  likeCount: number;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  commentId: string;
  postId: string;
  userId: string;
  content: string;
  createdAt: string;
}

export interface Like {
  likeId: string;
  postId: string;
  userId: string;
  createdAt: string;
}

export interface APIResponse<T = any> {
  statusCode: number;
  body: string;
  headers?: Record<string, string>;
}

export interface APIError {
  code: string;
  message: string;
  details?: any;
}
