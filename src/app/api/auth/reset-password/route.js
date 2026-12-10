import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { checkRateLimit, getClientIp, buildRateLimitHeaders } from '@/lib/rateLimiter';
import {
    PasswordResetUnavailableError,
    updatePasswordWithResetToken,
} from '@/lib/passwordReset';
import { resetPasswordSchema } from '@/lib/schemas';
import { parseJsonBody } from '@/lib/requestBody';

export async function POST(req) {
    const ip = getClientIp(req);
    const { isLimited, remaining, resetTime } = await checkRateLimit(`reset-password:${ip}`, { maxRequests: 5 });

    if (isLimited) {
        return NextResponse.json(
            { message: 'Muitas tentativas. Tente novamente em 15 minutos.' },
            { status: 429, headers: buildRateLimitHeaders({ remaining, resetTime }) }
        );
    }

    const parsedBody = await parseJsonBody(req);
    if (!parsedBody.ok) {
        return NextResponse.json({ message: 'Corpo da requisição inválido.' }, { status: 400 });
    }

    try {
        const body = parsedBody.data;
        const validation = resetPasswordSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                { message: 'Dados inválidos.', errors: validation.error.flatten().fieldErrors },
                { status: 400 }
            );
        }

        const { token, password } = validation.data;

        const passwordReset = await prisma.passwordReset.findUnique({
            where: { token },
            include: { user: true },
        });

        if (!passwordReset) {
            return NextResponse.json({ message: 'Token inválido ou expirado.' }, { status: 400 });
        }
        if (passwordReset.used) {
            return NextResponse.json({ message: 'Este token já foi utilizado. Solicite um novo.' }, { status: 400 });
        }
        if (new Date() > passwordReset.expiresAt) {
            return NextResponse.json({ message: 'Token expirado. Solicite um novo.' }, { status: 400 });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        // Transação garante que ambas as operações ocorram juntas
        await updatePasswordWithResetToken({
            prisma,
            passwordReset,
            hashedPassword,
        });

        return NextResponse.json({ message: 'Senha redefinida com sucesso.' });

    } catch (error) {
        if (error instanceof PasswordResetUnavailableError) {
            return NextResponse.json(
                { message: 'Este token já foi utilizado ou expirou. Solicite um novo.' },
                { status: 400 }
            );
        }

        return NextResponse.json({ message: 'Erro interno do servidor.' }, { status: 500 });
    }
}
