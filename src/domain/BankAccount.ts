import { DomainEvent, AccountCreatedData, MoneyDepositedData, MoneyWithdrawnData, AccountClosedData } from './events';

export enum AccountStatus {
    OPEN = 'OPEN',
    CLOSED = 'CLOSED'
}

export interface BankAccountState {
    accountId: string;
    ownerName: string;
    balance: number;
    currency: string;
    status: AccountStatus;
    eventNumber: number;
}

export class BankAccount {
    private state: BankAccountState;

    constructor(state?: BankAccountState) {
        this.state = state || {
            accountId: '',
            ownerName: '',
            balance: 0,
            currency: '',
            status: AccountStatus.OPEN,
            eventNumber: 0
        };
    }

    getState(): BankAccountState {
        return { ...this.state };
    }

    apply(event: DomainEvent): void {
        switch (event.eventType) {
            case 'AccountCreated':
                const createdData = event.data as AccountCreatedData;
                this.state = {
                    accountId: createdData.accountId,
                    ownerName: createdData.ownerName,
                    balance: createdData.initialBalance,
                    currency: createdData.currency,
                    status: AccountStatus.OPEN,
                    eventNumber: event.eventNumber
                };
                break;
            case 'MoneyDeposited':
                const depositedData = event.data as MoneyDepositedData;
                this.state.balance += depositedData.amount;
                this.state.eventNumber = event.eventNumber;
                break;
            case 'MoneyWithdrawn':
                const withdrawnData = event.data as MoneyWithdrawnData;
                this.state.balance -= withdrawnData.amount;
                this.state.eventNumber = event.eventNumber;
                break;
            case 'AccountClosed':
                this.state.status = AccountStatus.CLOSED;
                this.state.eventNumber = event.eventNumber;
                break;
        }
    }

    // Business Logic / Command Handlers (Enforcing Invariants)

    static create(id: string, owner: string, initialBalance: number, currency: string): Omit<DomainEvent, 'eventId' | 'timestamp' | 'version'> {
        if (initialBalance < 0) throw new Error('Initial balance cannot be negative');
        return {
            aggregateId: id,
            aggregateType: 'BankAccount',
            eventType: 'AccountCreated',
            data: { accountId: id, ownerName: owner, initialBalance, currency },
            eventNumber: 1
        };
    }

    deposit(amount: number, description: string, transactionId: string): Omit<DomainEvent, 'eventId' | 'timestamp' | 'version'> {
        if (this.state.status === AccountStatus.CLOSED) throw new Error('Account is closed');
        if (amount <= 0) throw new Error('Deposit amount must be positive');

        return {
            aggregateId: this.state.accountId,
            aggregateType: 'BankAccount',
            eventType: 'MoneyDeposited',
            data: { transactionId, amount, description },
            eventNumber: this.state.eventNumber + 1
        };
    }

    withdraw(amount: number, description: string, transactionId: string): Omit<DomainEvent, 'eventId' | 'timestamp' | 'version'> {
        if (this.state.status === AccountStatus.CLOSED) throw new Error('Account is closed');
        if (amount <= 0) throw new Error('Withdrawal amount must be positive');
        if (this.state.balance - amount < 0) throw new Error('Insufficient funds');

        return {
            aggregateId: this.state.accountId,
            aggregateType: 'BankAccount',
            eventType: 'MoneyWithdrawn',
            data: { transactionId, amount, description },
            eventNumber: this.state.eventNumber + 1
        };
    }

    close(reason: string): Omit<DomainEvent, 'eventId' | 'timestamp' | 'version'> {
        if (this.state.status === AccountStatus.CLOSED) throw new Error('Account is already closed');
        if (this.state.balance !== 0) throw new Error('Account balance must be zero to close');

        return {
            aggregateId: this.state.accountId,
            aggregateType: 'BankAccount',
            eventType: 'AccountClosed',
            data: { reason },
            eventNumber: this.state.eventNumber + 1
        };
    }
}
