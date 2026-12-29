/**
 * Retorna o nome de exibição do status em português.
 * @param {string} status - 'OPEN' | 'IN_PROGRESS' | 'CLOSED'
 * @returns {string}
 */
export function getStatusDisplayNamePT(status) {
    const statusMap = {
        OPEN: 'Aberto',
        IN_PROGRESS: 'Em Progresso',
        CLOSED: 'Fechado',
    };
    return statusMap[status] ?? status;
}

/**
 * Retorna as classes CSS do badge de status.
 * @param {string} status - 'OPEN' | 'IN_PROGRESS' | 'CLOSED'
 * @param {string} _theme - mantido por compatibilidade; cores resolvidas via tokens CSS
 * @returns {string}
 */
export function getStatusBadgeClasses(status, _theme = 'light') {
    const classMap = {
        OPEN: 'bg-success-soft text-success border border-success-border',
        IN_PROGRESS: 'bg-warning-soft text-warning border border-warning-border',
        CLOSED: 'bg-neutral-status-soft text-neutral-status border border-neutral-status-border',
    };

    return classMap[status] ?? 'bg-neutral-status-soft text-neutral-status border border-neutral-status-border';
}

/**
 * Retorna label e classes CSS do badge de prioridade.
 * @param {string} priority - 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
 * @param {string} _theme - mantido por compatibilidade; cores resolvidas via tokens CSS
 * @returns {{ label: string, classes: string }}
 */
export function getPriorityBadge(priority, _theme = 'light') {
    const map = {
        LOW:    { label: 'Baixa',   classes: 'bg-surface text-text-secondary border border-border-default font-normal' },
        MEDIUM: { label: 'Média',   classes: 'bg-neutral-status-soft text-neutral-status border border-border-strong font-medium' },
        HIGH:   { label: 'Alta',    classes: 'bg-warning-soft text-warning border border-warning-border font-medium' },
        URGENT: { label: 'Urgente', classes: 'bg-error-soft text-error border border-error-border font-semibold' },
    };

    return map[priority] ?? {
        label: priority,
        classes: 'bg-neutral-status-soft text-neutral-status border border-neutral-status-border',
    };
}