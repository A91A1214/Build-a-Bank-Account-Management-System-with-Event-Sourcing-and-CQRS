import { BankAccount } from '../domain/BankAccount';
import { AggregateRepository } from '../infrastructure/AggregateRepository';
import { ProjectionManager } from '../projections/ProjectionManager';

export class CommandService {
    static async createAccount(accountId: string, ownerName: string, initialBalance: number, currency: string) {
        const existing = await AggregateRepository.load(accountId);
        if (existing) {
            throw new Error('ALREADY_EXISTS');
        }

        const event = BankAccount.create(accountId, ownerName, initialBalance, currency);
        const persisted = await AggregateRepository.save(event);
        await ProjectionManager.handleEvent(persisted);
        return persisted;
    }

    static async deposit(accountId: string, amount: number, description: string, transactionId: string) {
        const bankAccount = await AggregateRepository.load(accountId);
        if (!bankAccount) throw new Error('NOT_FOUND');

        const event = bankAccount.deposit(amount, description, transactionId);
        const persisted = await AggregateRepository.save(event);
        await ProjectionManager.handleEvent(persisted);
        return persisted;
    }

    static async withdraw(accountId: string, amount: number, description: string, transactionId: string) {
        const bankAccount = await AggregateRepository.load(accountId);
        if (!bankAccount) throw new Error('NOT_FOUND');

        const event = bankAccount.withdraw(amount, description, transactionId);
        const persisted = await AggregateRepository.save(event);
        await ProjectionManager.handleEvent(persisted);
        return persisted;
    }

    static async closeAccount(accountId: string, reason: string) {
        const bankAccount = await AggregateRepository.load(accountId);
        if (!bankAccount) throw new Error('NOT_FOUND');

        const event = bankAccount.close(reason);
        const persisted = await AggregateRepository.save(event);
        await ProjectionManager.handleEvent(persisted);
        return persisted;
    }
}
