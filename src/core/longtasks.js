'use strict';
// Long Task Engine (5.0 A4): trabalhos extensos divididos em etapas
// legitimas dentro do limite real da ponte (~600 s por turno). Cada etapa
// e uma tarefa normal na MESMA sessao Muse (continuidade real de
// conversa); o motor nunca reenvia uma etapa que a ponte ainda esta a
// executar — perda de comunicacao nao e tratada como falha.
function excerpt(text, n) { const t = String(text || '').replace(/\s+/g, ' ').trim(); return t.length > (n || 220) ? t.slice(0, n || 220) + '…' : t; }
function buildSummary(steps) { return steps.filter(s => s.state === 'feita').map(s => '- ' + s.title + ': ' + excerpt(s.result, 160)).join('\n').slice(-1400); }
function createEngine(deps) {
  const { db, bridge, contextFor, onEvent } = deps;
  let ticking = false;
  function save(task, plan) { db.updateLongTask(task.id, { state: task.state, plan: JSON.stringify(plan), step_idx: task.step_idx, summary: task.summary, current_task_id: task.current_task_id, current_since: task.current_since }); }
  async function tick() {
    if (ticking) return; ticking = true;
    try {
      const history = bridge.tasksHistory ? bridge.tasksHistory(120) : [];
      for (const task of db.listLongTasks(null)) {
        if (task.state !== 'ativa') continue;
        let plan; try { plan = JSON.parse(task.plan); } catch (e) { continue; }
        const steps = plan.steps || [];
        if (task.current_task_id) {
          const st = (bridge.taskStatus ? bridge.taskStatus(task.current_task_id) : null) || history.find(t => t.taskId === task.current_task_id || t.id === task.current_task_id);
          const step = steps[task.step_idx];
          if (!st) { const age = Date.now() - Date.parse(task.current_since || task.updated_at || task.created_at); if (age < 90000) continue; if (step) { step.attempts = (step.attempts || 0) + 1; step.state = step.attempts > task.max_attempts ? 'bloqueada' : 'pendente'; } task.current_task_id = ''; if (step && step.state === 'bloqueada') task.state = 'bloqueada'; save(task, plan); continue; }
          if (['queued', 'sent', 'working'].includes(st.state)) continue; // ainda a correr: NAO reenviar
          if (st.state === 'done') { const rep = bridge.getReply(task.current_task_id); const text = rep && rep.reply ? rep.reply : ''; if (step) { step.state = 'feita'; step.result = excerpt(text, 600); } task.summary = buildSummary(steps); task.current_task_id = ''; task.step_idx = task.step_idx + 1; if (onEvent) onEvent('step-done', task, step, text); if (task.step_idx >= steps.length) { task.state = 'concluida'; if (onEvent) onEvent('finished', task, null, ''); } save(task, plan); continue; }
          // error / cancelled / outro estado terminal
          if (step) { step.attempts = (step.attempts || 0) + 1; if (step.attempts > task.max_attempts) { step.state = 'bloqueada'; task.state = 'bloqueada'; if (onEvent) onEvent('blocked', task, step, st.state); } else step.state = 'pendente'; }
          task.current_task_id = ''; save(task, plan); continue;
        }
        const idx = steps.findIndex(s => s.state === 'pendente');
        if (idx === -1) { if (steps.length && steps.every(s => s.state === 'feita')) { task.state = 'concluida'; save(task, plan); } continue; }
        const step = steps[idx]; task.step_idx = idx;
        const prompt = '[Tarefa longa "' + task.title + '" — etapa ' + (idx + 1) + ' de ' + steps.length + ': ' + step.title + ']\n' + (step.prompt || step.title) + (task.summary ? '\n\nProgresso das etapas anteriores (resumo):\n' + task.summary : '') + '\n\nTrabalha apenas nesta etapa, verifica o resultado e confirma em poucas linhas o que foi feito.';
        const sent = bridge.sendTask({ projectKey: task.project_key, prompt, context: contextFor ? contextFor(task) : '', timeoutSec: 590 });
        step.state = 'em_curso'; task.current_task_id = sent.id; task.current_since = new Date().toISOString();
        if (onEvent) onEvent('step-sent', task, step, prompt);
        save(task, plan);
      }
    } finally { ticking = false; }
  }
  return { tick };
}
module.exports = { createEngine, buildSummary, excerpt };
