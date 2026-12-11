import apiClient from '@/lib/axios';
import { BackendResponseObject } from './authService';

export interface CommentApiResponse {
  id: number;
  product_id?: number;
  user_id?: number;
  user_name?: string;
  user?: {
    id: number;
    fullname: string;
  };
  content: string;
  rating?: number;
  created_at?: string;
  updated_at?: string;
}

export interface CanReviewResponse {
  can_review: boolean;
  my_reviews: CommentApiResponse[];
}

export const commentService = {
  getAll: (productId: number | string, userId?: number | string): Promise<BackendResponseObject<CommentApiResponse[]>> =>
    apiClient.get('/comments/public/get-all', {
      params: { product_id: productId, ...(userId ? { user_id: userId } : {}) },
    }),

  canReview: (productId: number | string): Promise<BackendResponseObject<CanReviewResponse>> =>
    apiClient.get('/comments/user/can-review', {
      params: { product_id: productId },
    }),

  create: (
    productId: number | string,
    content: string,
    rating = 5
  ): Promise<BackendResponseObject<CommentApiResponse>> =>
    apiClient.post('/comments/user/create', {
      product_id: Number(productId),
      content,
      rating,
    }),

  update: (
    commentId: number | string,
    productId: number | string,
    content: string,
    rating = 5
  ): Promise<BackendResponseObject<CommentApiResponse>> =>
    apiClient.put(`/comments/user/update/${commentId}`, {
      product_id: Number(productId),
      content,
      rating,
    }),

  deleteByUser: (commentId: number | string): Promise<BackendResponseObject<null>> =>
    apiClient.delete(`/comments/user/delete/${commentId}`),

  deleteByAdmin: (commentId: number | string): Promise<BackendResponseObject<null>> =>
    apiClient.delete(`/comments/admin/delete/${commentId}`),
};
