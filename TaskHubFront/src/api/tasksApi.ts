import { apiClient } from "./axios";
import type { TaskRequest, TaskResponse, TaskStatus } from "../types/model";

export interface SearchTasksParams {
    status?: TaskStatus;
    category?: string;
    createdAfter?: string;
}
export async function getAllTasks(): Promise<TaskResponse[]> {
const response = await apiClient.get<TaskResponse[]>(`/tasks`);
return response.data;
}
export async function getTaskById(id: number): Promise<TaskResponse>{
    const response = await apiClient.get<TaskResponse>(`/tasks/${id}`);
    return response.data;
}
export async function createTask(payload: TaskRequest): Promise<TaskResponse> {
    const response = await apiClient.post<TaskResponse>(`/tasks`,payload);
    return response.data;
}
export async function updateTask(id:number, payload:TaskRequest): Promise<TaskResponse> {
    const response = await apiClient.put<TaskResponse>(`/tasks/${id}`,payload);
    return response.data;
}
export async function updateTaskStatus(id:number,status: TaskStatus): Promise<TaskResponse> {
    const response = await apiClient.patch<TaskResponse>(`/tasks/${id}/status`,null, {
        params: {status },
    });
    return response.data;
    }
    export async function searchTasks(params: SearchTasksParams): Promise<TaskResponse[]> {
        const response = await apiClient.get<TaskResponse[]>(`/tasks/search`, {
            params,
        });
        return response.data;
}
export async function deleteTask(id: number): Promise<void> {
    await apiClient.delete<void>(`/tasks/${id}`);
}