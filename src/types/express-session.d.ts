import { UserPayload } from '../interfaces/UserPayload';

declare global {
    namespace Express {
        interface Request {
            user?: {
                userId: number;
                tenantId: number;
                roles: string[];
            };
        }
    }
}