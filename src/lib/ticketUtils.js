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
 * @param {string} theme - 'light' | 'dark'
 * @returns {string}
 */
export function getStatusBadgeClasses(status, theme = 'dark') {
    const darkClassMap = {
        OPEN: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
        IN_PROGRESS: 'bg-amber-500/15 text-amber-300 border border-amber-500/30',
        CLOSED: 'bg-slate-500/15 text-slate-300 border border-slate-500/30',
    };
    
    const lightClassMap = {
        OPEN: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
        IN_PROGRESS: 'bg-amber-50 text-amber-700 border border-amber-200',
        CLOSED: 'bg-slate-100 text-slate-700 border border-slate-300',
    };
    
    const classMap = theme === 'light' ? lightClassMap : darkClassMap;
    return classMap[status] ?? (theme === 'light' ? 'bg-slate-100 text-slate-700 border border-slate-300' : 'bg-slate-500/15 text-slate-300 border border-slate-500/30');
}

/**
 * Retorna label e classes CSS do badge de prioridade.
 * @param {string} priority - 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
 * @returns {{ label: string, classes: string }}
 */
export function getPriorityBadge(priority, theme = 'dark') {
    const darkMap = {
        LOW:    { label: 'Baixa',   classes: 'bg-slate-500/15 text-slate-300 border border-slate-500/30' },
        MEDIUM: { label: 'Média',   classes: 'bg-blue-500/15 text-blue-300 border border-blue-500/30' },
        HIGH:   { label: 'Alta',    classes: 'bg-orange-500/15 text-orange-300 border border-orange-500/30' },
        URGENT: { label: 'Urgente', classes: 'bg-red-500/15 text-red-300 border border-red-500/30' },
    };
    
    const lightMap = {
        LOW:    { label: 'Baixa',   classes: 'bg-slate-100 text-slate-600 border border-slate-300' },
        MEDIUM: { label: 'Média',   classes: 'bg-blue-50 text-blue-700 border border-blue-200' },
        HIGH:   { label: 'Alta',    classes: 'bg-orange-50 text-orange-700 border border-orange-200' },
        URGENT: { label: 'Urgente', classes: 'bg-red-50 text-red-700 border border-red-200' },
    };

    const map = theme === 'light' ? lightMap : darkMap;
    return map[priority] ?? { label: priority, classes: theme === 'light' ? 'bg-slate-100 text-slate-700 border border-slate-300' : 'bg-slate-500/15 text-slate-300 border border-slate-500/30' };
}