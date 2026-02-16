import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export type Time = bigint;
export interface UserProfile {
    userName: string;
}
export interface MessageView {
    content: string;
    deliveredTo: Array<[string, Time]>;
    author: string;
    timestamp: Time;
    readBy: Array<[string, Time]>;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addUserInfo(id: string, siteUrl: string, deploymentTarget: string): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    authenticateChatSession(passcode: string): Promise<string | null>;
    deleteChatData(): Promise<void>;
    deleteChatDataWithPasscode(passcode: string): Promise<void>;
    /**
     * / Fetches the latest messages from the chat.
     * / This function returns the newest messages (with lower indices) first.
     */
    fetchLatestMessages(passcode: string, limit: bigint): Promise<Array<MessageView>>;
    fetchMessages(passcode: string, offset: bigint, limit: bigint): Promise<Array<MessageView>>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getLastSeen(passcode: string): Promise<Array<[string, Time]>>;
    getUserDeploymentTarget(id: string): Promise<string>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    getUserSiteUrl(id: string): Promise<string>;
    isCallerAdmin(): Promise<boolean>;
    isUserRegistered(id: string): Promise<boolean>;
    markMessagesDelivered(passcode: string): Promise<void>;
    markMessagesRead(passcode: string): Promise<void>;
    removeUserInfo(id: string): Promise<void>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    sendMessage(passcode: string, content: string): Promise<void>;
    updateLastSeen(passcode: string): Promise<void>;
}
