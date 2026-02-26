import { DomainEvent } from '../domain/events';

export interface IProjection {
    name: string;
    handle(event: DomainEvent): Promise<void>;
    rebuild(): Promise<void>;
}
