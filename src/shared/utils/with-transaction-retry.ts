import { Prisma } from "../../../generated/prisma/client.js";

interface TransactionRetryOptions {
    maxRetries?: number;
}

export const withTransactionRetry = async <T>(
    operation: () => Promise<T>,
    options: TransactionRetryOptions = {},
): Promise<T> => {
    const maxRetries = options.maxRetries ?? 3;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            return await operation();
        } catch (error) {
            const isTransactionConflict =
                error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034";

            if (!isTransactionConflict || attempt === maxRetries) {
                throw error;
            }

            const delay = 50 * 2 ** attempt;

            await new Promise<void>((resolve) => {
                setTimeout(resolve, delay);
            });
        }
    }

    throw new Error("Transaction retry limit exceeded.");
};
