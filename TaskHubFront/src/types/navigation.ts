export type NavTabKey = 'tasks' | 'my-tasks' | 'profile';

export interface NavItem {
    key: NavTabKey;
    label: string;
    to: string;
}
export interface UserGreetingInfo{
    firstName?:string;
    lastName?:string;
    username?:string;
}