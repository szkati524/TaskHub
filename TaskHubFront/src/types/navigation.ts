import type { Role } from "./model";
export type NavTabKey = 'tasks' | 'my-tasks' | 'profile';

export interface NavItem {
    key: NavTabKey;
    label: string;
    to: string;
}
export interface UserGreetingInfo{
    username?:string;
    role?:Role;
}