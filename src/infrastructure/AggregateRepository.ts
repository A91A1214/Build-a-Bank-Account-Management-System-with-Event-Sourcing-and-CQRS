import { BankAccount, BankAccountState } from '../domain/BankAccount';
import { EventStore } from './EventStore';
import { SnapshotStore } from './SnapshotStore';
import { DomainEvent } from '../domain/events';

export class AggregateRepository {
    static async load(accountId: string): Promise<BankAccount | null> {
        const snapshot = await SnapshotStore.getSnapshot(accountId);
        let bankAccount: BankAccount;
        let startEventNumber = 0;

        if (snapshot) {
            bankAccount = new BankAccount(snapshot.snapshotData as BankAccountState);
            startEventNumber = snapshot.lastEventNumber;
        } else {
            bankAccount = new BankAccount();
        }

        const events = await EventStore.getEventsAfter(accountId, startEventNumber);

        if (events.length === 0 && !snapshot) {
            return null;
        }

        for (const event of events) {
            bankAccount.apply(event);
        }

        return bankAccount;
    }

    static async save(event: Omit<DomainEvent, 'eventId' | 'timestamp' | 'version'>): Promise<DomainEvent> {
        const persistedEvent = await EventStore.appendEvent(event);

        // Automatic Snapshotting: Triggered at 51st, 101st, 151st etc. events
        if (persistedEvent.eventNumber > 50 && (persistedEvent.eventNumber - 1) % 50 === 0) {
            const bankAccount = await this.load(persistedEvent.aggregateId);
            if (bankAccount) {
                await SnapshotStore.saveSnapshot(
                    persistedEvent.aggregateId,
                    bankAccount.getState(),
                    persistedEvent.eventNumber
                );
            }
        }

        return persistedEvent;
    }
}
