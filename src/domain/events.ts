export interface DomainEvent {
    eventId: string;
    aggregateId: string;
    aggregateType: string;
    eventType: string;
    data: any;
    eventNumber: number;
    timestamp: Date;
    version: number;
}

export interface AccountCreatedData {
    accountId: string;
    ownerName: string;
    initialBalance: number;
    currency: string;
}

export interface MoneyDepositedData {
    transactionId: string;
    amount: number;
    description: string;
}

export interface MoneyWithdrawnData {
    transactionId: string;
    amount: number;
    description: string;
}

export interface AccountClosedData {
    reason: string;
}
