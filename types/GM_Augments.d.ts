declare module "$" {
    interface GmPartitionKeyType {
        topLevelSite?: string;
    }

    export interface GmCookieListOptions {
        url?: string;
        domain?: string;
        name?: string;
        path?: string;
        partitionKey?: GmPartitionKeyType;
    }

    export interface GmCallbackCookie {
        domain: string;
        expirationDate?: number;
        firstPartyDomain?: string;
        partitionKey?: GmPartitionKeyType;
        hostOnly: boolean;
        httpOnly: boolean;
        name: string;
        path: string;
        sameSite: string;
        secure: boolean;
        session: boolean;
        value: string;
    }
}
export {};