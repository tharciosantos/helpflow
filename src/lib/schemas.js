import { z } from 'zod';
import { randomInt } from 'crypto';

export const createTicketSchema = z.object({
    title: z
        .string({ required_error: 'O título é obrigatório.' })
        .min(5, 'O título deve ter pelo menos 5 caracteres.')
        .max(100, 'O título não pode ter mais de 100 caracteres.')
        .trim(),
    description: z
        .string({ required_error: 'A descrição é obrigatória.' })
        .min(1, 'A descrição é obrigatória.')
        .max(2000, 'A descrição não pode ter mais de 2000 caracteres.')
        .trim(),
    // optional: se não vier no body, o Zod simplesmente ignora
    // e o Prisma usa o @default(MEDIUM) do schema.prisma
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
}).strict();

// PATCH mínimo (só status): estrito para não mascarar campos com erro de
// digitação. Payloads com conteúdo vão por updateTicketSchema, que é tolerante
// porque carrega vários campos opcionais.
//
// `expectedUpdatedAt` é metadado de controle de concorrência (update otimista),
// não conteúdo do chamado: é aceito aqui e validado na rota.
export const updateTicketStatusSchema = z.object({
    status: z.enum(['OPEN', 'IN_PROGRESS', 'CLOSED'], {
        error: 'Status inválido.',
    }),
    expectedUpdatedAt: z.string().optional(),
}).strict();

export const updateTicketSchema = z.object({
    title: z
        .string()
        .min(5, 'O título deve ter pelo menos 5 caracteres.')
        .max(100, 'O título não pode ter mais de 100 caracteres.')
        .trim()
        .optional(),
    description: z
        .string()
        .max(2000, 'A descrição não pode ter mais de 2000 caracteres.')
        .trim()
        .optional(),
    // Permite editar status e prioridade também pelo formulário de edição
    status: z.enum(['OPEN', 'IN_PROGRESS', 'CLOSED']).optional(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
    agentId: z.string().uuid().nullable().optional(),
    // Prazo manual (só AGENT; rota barra CLIENT via getForbiddenTicketFields).
    // Aceita ISO com offset (ex.: 2026-10-20T14:30:00.000Z) ou null para limpar.
    dueAt: z.string().min(1).nullable().optional(),
    // Quando true e a prioridade mudou, o prazo é recalculado do SLA.
    recalcDue: z.boolean().optional(),
    expectedUpdatedAt: z.string().optional(),
}).strict();

export const registerCompanySchema = z.object({
    // Explícito desde a AUD-40: a rota não deriva o tipo pela presença de
    // `companyName`/`companyCode`. Um campo de vínculo que não pertence ao
    // tipo escolhido é recusado pelo `.strict()`.
    accountType: z.literal('COMPANY', {
        error: 'Tipo de conta obrigatório: use COMPANY ou EMPLOYEE.',
    }),
    name: z.string({ required_error: 'Nome do responsável é obrigatório.' }).trim().min(2, 'Nome deve ter pelo menos 2 caracteres.'),
    companyName: z.string({ required_error: 'Nome da empresa é obrigatório.' }).trim().min(2, 'Nome da empresa deve ter pelo menos 2 caracteres.').max(80, 'Nome da empresa deve ter no máximo 80 caracteres.'),
    email: z.string({ required_error: 'Email é obrigatório.' }).trim().toLowerCase().email('Email inválido.'),
    password: z.string().min(8, 'A senha deve ter pelo menos 8 caracteres.'),
    confirmPassword: z.string().min(8, 'A confirmação de senha deve ter pelo menos 8 caracteres.'),
}).strict().refine((data) => data.password === data.confirmPassword, {
    message: 'As senhas não coincidem.',
    path: ['confirmPassword'],
});

export const registerEmployeeSchema = z.object({
    accountType: z.literal('EMPLOYEE', {
        error: 'Tipo de conta obrigatório: use COMPANY ou EMPLOYEE.',
    }),
    name: z.string({ required_error: 'Nome é obrigatório.' }).trim().min(2, 'Nome deve ter pelo menos 2 caracteres.'),
    companyCode: z.string({ required_error: 'Código da empresa é obrigatório.' }).trim().toUpperCase().min(3, 'Código da empresa inválido.').max(30, 'Código da empresa inválido.'),
    email: z.string({ required_error: 'Email é obrigatório.' }).trim().toLowerCase().email('Email inválido.'),
    password: z.string().min(8, 'A senha deve ter pelo menos 8 caracteres.'),
    confirmPassword: z.string().min(8, 'A confirmação de senha deve ter pelo menos 8 caracteres.'),
}).strict().refine((data) => data.password === data.confirmPassword, {
    message: 'As senhas não coincidem.',
    path: ['confirmPassword'],
});

// Envelope de `/api/register` (AUD-40): só COMPANY e EMPLOYEE, nunca derivado
// de outros campos. A rota só chama este schema quando `accountType` está
// presente no corpo.
export const registerAccountTypeSchema = z.enum(['COMPANY', 'EMPLOYEE'], {
    error: 'Tipo de conta inválido. Use COMPANY ou EMPLOYEE.',
});

// Fluxo 3 (AUD-41): conta sem empresa, aceita por compatibilidade com as
// suítes de teste. Sem `accountType`, `companyName` ou `companyCode`, para não
// aceitar em silêncio um cadastro de empresa/funcionário com campos vazios.
export const registerSchema = z.object({
    accountType: z.never({ error: 'Informe accountType COMPANY ou EMPLOYEE para vincular a conta a uma empresa.' }).optional(),
    companyName: z.never({ error: 'Nome da empresa exige accountType: COMPANY.' }).optional(),
    companyCode: z.never({ error: 'Código da empresa exige accountType: EMPLOYEE.' }).optional(),
    role: z.enum(['CLIENT', 'AGENT']).optional(),
    name: z.string({ required_error: 'Nome é obrigatório.' }).trim().min(2, 'Nome deve ter pelo menos 2 caracteres.'),
    email: z.string().trim().toLowerCase().email('Email inválido.'),
    password: z.string().min(8, 'A senha deve ter pelo menos 8 caracteres.'),
    confirmPassword: z.string().min(8, 'A confirmação de senha deve ter pelo menos 8 caracteres.'),
}).strict().refine((data) => data.password === data.confirmPassword, {
    message: 'As senhas não coincidem.',
    path: ['confirmPassword'],
});

export function generateCompanyCode(companyName = 'HELP') {
    const cleanPrefix = companyName
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]/g, '')
        .toUpperCase()
        .slice(0, 4) || 'CORP';
    const randomSuffix = randomInt(1000, 10000);
    return `${cleanPrefix}-${randomSuffix}`;
}

// Schema para solicitar reset de senha
export const forgotPasswordSchema = z.object({
    email: z
        .string({ required_error: 'Email é obrigatório.' })
        .trim()
        .toLowerCase()
        .email('Email inválido.'),
});

// Schema para redefinir senha
export const resetPasswordSchema = z.object({
    token: z
        .string({ required_error: 'Token é obrigatório.' })
        .min(1, 'Token inválido.'),
    password: z
        .string({ required_error: 'Senha é obrigatória.' })
        .min(8, 'A senha deve ter pelo menos 8 caracteres.'),
    confirmPassword: z
        .string({ required_error: 'Confirmação é obrigatória.' })
        .min(8, 'A confirmação deve ter pelo menos 8 caracteres.'),
}).refine((data) => data.password === data.confirmPassword, {
    message: 'As senhas não coincidem.',
    path: ['confirmPassword'],
});

// Schema para comentários em chamados
export const createCommentSchema = z.object({
    content: z
        .string({ required_error: 'O comentário é obrigatório.' })
        .trim()
        .min(1, 'O comentário não pode ficar vazio.')
        .max(2000, 'O comentário não pode ter mais de 2000 caracteres.'),
    // Enum extensível: PUBLIC visível a todos com acesso; INTERNAL só AGENT.
    // CLIENT que enviar INTERNAL recebe 403 na rota (defesa em profundidade).
    visibility: z.enum(['PUBLIC', 'INTERNAL']).optional().default('PUBLIC'),
}).strict();

