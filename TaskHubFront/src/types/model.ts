export type Role = "ROLE_ADMIN" | "ROLE_PM" | "ROLE_EMPLOYEE";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type TaskStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";

export interface LoginRequest  {
    username: string;
    password: string;
}
export interface RegisterRequest {
    username: string;
    password: string;
    email: string;
    role?: Role;
}
export interface AuthResponse {
    token: string;
    username: string;
    role: Role;
}
export interface UserResponse{
    id:number;
    username: string;
    email: string;
    role: Role;
}
export interface TaskRequest {
    title:string;
    description?:string;
    priority:TaskPriority;
    category?:string;
    assigneeId?: number | null;
}
export interface TaskResponse{
    id:number;
    title:string;
    description:string | null;
    status: TaskStatus;
    priority:TaskPriority;
    category: string | null;
    createdAt: string;
    updatedAt: string | null;
    assigneeId:number | null;
    assigneeUsername: string | null;
    reporterUsername: string | null;
}
export interface CommentRequest {
    content:string;
}
export interface CommentResponse {
    id: number;
    content:string;
    createdAt:string;
    authorUsername:string;
}
export interface UserRequest{
    username:string;
    password:string;
    email:string;
    role?:Role;
}