import { apiClient } from "./axios";
import type { CommentRequest,CommentResponse } from "../types/model";

export async function getCommentsByTaskId(taskId: number): Promise<CommentResponse[]>{
    const response = await apiClient.get<CommentResponse[]>(`/tasks/${taskId}/comments`);
    return response.data;
}
export async function addComment(taskId: number,payload: CommentRequest): Promise<CommentResponse> {
    const response = await apiClient.post<CommentResponse>(`/tasks/${taskId}/comments`,payload);
    return response.data;
}
export async function updateComment(commentId: number,payload: CommentRequest): Promise<CommentResponse> {
    const response = await apiClient.put<CommentResponse>(`/tasks/comments/${commentId}`,payload);
    return response.data;
}
export async function deleteComment(commentId:number): Promise<void> {
    await apiClient.delete<void>(`/tasks/comments/${commentId}`);
}