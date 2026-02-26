import express, { Request, Response } from 'express';
import { CommandService } from './services/CommandService';
import { query } from './utils/db';
import { EventStore } from './infrastructure/EventStore';
import { ProjectionManager } from './projections/ProjectionManager';

const app = express();
app.use(express.json());

const PORT = process.env.API_PORT || 8080;

// POST /api/accounts
app.post('/api/accounts', async (req: Request, res: Response) => {
    try {
        const { accountId, ownerName, initialBalance, currency } = req.body;
        if (!accountId || !ownerName || initialBalance === undefined || !currency) {
            return res.status(400).json({ error: 'Missing fields' });
        }
        await CommandService.createAccount(accountId, ownerName, initialBalance, currency);
        res.status(202).send();
    } catch (error: any) {
        if (error.message === 'ALREADY_EXISTS') return res.status(409).json({ error: 'Account already exists' });
        res.status(400).json({ error: error.message });
    }
});

// POST /api/accounts/{accountId}/deposit
app.post('/api/accounts/:accountId/deposit', async (req: Request, res: Response) => {
    try {
        const { amount, description, transactionId } = req.body;
        await CommandService.deposit(req.params.accountId, amount, description, transactionId);
        res.status(202).send();
    } catch (error: any) {
        if (error.message === 'NOT_FOUND') return res.status(404).send();
        if (error.message === 'Account is closed') return res.status(409).json({ error: error.message });
        res.status(400).json({ error: error.message });
    }
});

// POST /api/accounts/{accountId}/withdraw
app.post('/api/accounts/:accountId/withdraw', async (req: Request, res: Response) => {
    try {
        const { amount, description, transactionId } = req.body;
        await CommandService.withdraw(req.params.accountId, amount, description, transactionId);
        res.status(202).send();
    } catch (error: any) {
        if (error.message === 'NOT_FOUND') return res.status(404).send();
        if (error.message === 'Insufficient funds' || error.message === 'Account is closed') return res.status(409).json({ error: error.message });
        res.status(400).json({ error: error.message });
    }
});

// POST /api/accounts/{accountId}/close
app.post('/api/accounts/:accountId/close', async (req: Request, res: Response) => {
    try {
        const { reason } = req.body;
        await CommandService.closeAccount(req.params.accountId, reason);
        res.status(202).send();
    } catch (error: any) {
        if (error.message === 'NOT_FOUND') return res.status(404).send();
        if (error.message === 'Account balance must be zero to close' || error.message === 'Account is already closed') return res.status(409).json({ error: error.message });
        res.status(400).json({ error: error.message });
    }
});

// GET /api/accounts/{accountId}
app.get('/api/accounts/:accountId', async (req: Request, res: Response) => {
    const result = await query('SELECT * FROM account_summaries WHERE account_id = $1', [req.params.accountId]);
    if (result.rows.length === 0) return res.status(404).send();
    const row = result.rows[0];
    res.json({
        accountId: row.account_id,
        ownerName: row.owner_name,
        balance: parseFloat(row.balance),
        currency: row.currency,
        status: row.status
    });
});

// GET /api/accounts/{accountId}/events
app.get('/api/accounts/:accountId/events', async (req: Request, res: Response) => {
    const events = await EventStore.getEvents(req.params.accountId);
    res.json(events.map(e => ({
        eventId: e.eventId,
        eventType: e.eventType,
        eventNumber: e.eventNumber,
        data: e.data,
        timestamp: e.timestamp.toISOString()
    })));
});

// GET /api/accounts/{accountId}/balance-at/{timestamp}
app.get('/api/accounts/:accountId/balance-at/:timestamp', async (req: Request, res: Response) => {
    const timestamp = new Date(req.params.timestamp);
    const sql = `SELECT event_type, event_data FROM events WHERE aggregate_id = $1 AND timestamp <= $2 ORDER BY event_number ASC`;
    const result = await query(sql, [req.params.accountId, timestamp]);

    let balance = 0;
    for (const row of result.rows) {
        if (row.event_type === 'AccountCreated') balance = row.event_data.initialBalance;
        else if (row.event_type === 'MoneyDeposited') balance += row.event_data.amount;
        else if (row.event_type === 'MoneyWithdrawn') balance -= row.event_data.amount;
    }

    res.json({
        accountId: req.params.accountId,
        balanceAt: balance,
        timestamp: timestamp.toISOString()
    });
});

// GET /api/accounts/{accountId}/transactions
app.get('/api/accounts/:accountId/transactions', async (req: Request, res: Response) => {
    const page = parseInt(req.query.page as string || '1');
    const pageSize = parseInt(req.query.pageSize as string || '10');
    const offset = (page - 1) * pageSize;

    const countRes = await query('SELECT COUNT(*) FROM transaction_history WHERE account_id = $1', [req.params.accountId]);
    const totalCount = parseInt(countRes.rows[0].count);

    const itemsRes = await query(
        'SELECT * FROM transaction_history WHERE account_id = $1 ORDER BY timestamp DESC LIMIT $2 OFFSET $3',
        [req.params.accountId, pageSize, offset]
    );

    res.json({
        currentPage: page,
        pageSize: pageSize,
        totalPages: Math.ceil(totalCount / pageSize),
        totalCount: totalCount,
        items: itemsRes.rows.map((row: any) => ({
            transactionId: row.transaction_id,
            type: row.type,
            amount: parseFloat(row.amount),
            description: row.description,
            timestamp: row.timestamp.toISOString()
        }))
    });
});

// POST /api/projections/rebuild
app.post('/api/projections/rebuild', async (req: Request, res: Response) => {
    ProjectionManager.rebuild().catch(console.error);
    res.status(202).json({ message: 'Projection rebuild initiated.' });
});

// GET /api/projections/status
app.get('/api/projections/status', async (req: Request, res: Response) => {
    const status = await ProjectionManager.getStatus();
    res.json(status);
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
