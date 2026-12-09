# Pendências para o piloto do Tratto no Salão Aura

Atualizado em: 2026-12-09
Origem: auditoria do código (commit `1d4841a`) cruzada com o mapa operacional Tratto × Trinks
e com os prints em `sistema trinks lider no mercado/`.

Planilha completa (59 funções do Trinks, com status no Tratto e fase):
https://claude.ai/artifact/H6RXgjsASL7xhcG2qqnKtB

## Regra de produto

- Paridade antes de inovação: só entra recurso novo depois que o piloto passar.
- Dinheiro, agenda e comissão precisam bater com o Trinks.
- O Trinks continua sendo a referência de comparação durante o piloto.
- Copiar a função do Trinks, nunca o código, os textos ou o visual dele.
- Fora do escopo até o piloto passar: clube de assinaturas, nota fiscal, fidelidade, cupons,
  vale-presente, estoque completo, SaaS multi-salão, envio automático de WhatsApp.

## Estado atual (dez/2026)

- `npx tsc --noEmit` e `next build` passam.
- Pronto e gravando no Supabase: clientes, profissionais (horários, permissões, folgas,
  comissão padrão e exceção por serviço), serviços, agenda (criar, remarcar, cancelar, status,
  bloqueio de conflito), concluir atendimento (valor final, desconto, forma de pagamento,
  comissão em `appointment_commissions`), fechamento diário (`daily_closings`), importação por planilha.

## Pendências do piloto (fazer nesta ordem, uma por vez)

| # | Pendência | Onde mexer | Teste de aceite |
|---|---|---|---|
| 1 | **Bug:** a agenda busca dias fechados em `daily_closures`, tabela que não existe. O nome certo é `daily_closings` | `src/app/[tenantSlug]/(admin)/agenda/page.tsx` (por volta da linha 109) | Fechar o caixa de um dia e ver a agenda desse dia bloqueada |
| 2 | Histórico de atendimentos na ficha da cliente (data, serviço, profissional, valor, status) | `src/app/[tenantSlug]/(admin)/clientes/page.tsx` | Agendar e concluir para uma cliente e ver o atendimento na ficha |
| 3 | Agenda por cliente (todos os agendamentos de uma cliente) | Pode reaproveitar a tela do item 2 | Buscar uma cliente e ver passados e futuros |
| 4 | Registro de alterações: quem criou, remarcou, cancelou ou mudou status, e quando | Tabela `appointment_logs` (existe no schema, nada grava nela); modais em `src/components/agenda/` | Remarcar um horário e ver o registro com usuário e data |
| 5 | Lista "clientes de amanhã" com link wa.me para a secretária revisar e enviar. Sem envio automático | `src/app/[tenantSlug]/(admin)/marketing/whatsapp/page.tsx` (hoje só visual) | Gerar a lista de amanhã e abrir o WhatsApp com a mensagem pronta |
| 6 | Comanda com vários serviços e produtos no mesmo atendimento | `src/components/agenda/complete-appointment-modal.tsx` (hoje 1 serviço por vez) | Fechar atendimento com 2 serviços e 1 produto e ver tudo no caixa |
| 7 | Comissão e relatório por profissional por período (semana, mês), não só por dia | `src/app/[tenantSlug]/(admin)/financeiro/page.tsx` e `fechamento/page.tsx` | Atendimento de R$ 100 a 40% gera R$ 40 e aparece no total do mês da profissional |
| 8 | Fluxo por forma de pagamento em qualquer período | `fechamento/page.tsx` | Ver Pix, dinheiro, débito e crédito de uma semana |
| 9 | Cadastro das formas de pagamento (hoje é lista fixa no modal) | Configurações + modal de concluir | Cadastrar uma forma nova e usá-la ao concluir |
| 10 | Horário de funcionamento do salão (além do horário de cada profissional) | `src/app/[tenantSlug]/(admin)/configuracoes/` | Fora do horário do salão não deixa agendar |
| 11 | Feriados bloqueando agenda e agendamento online | `configuracoes/page.tsx` + `book/page.tsx` | Cadastrar feriado e não conseguir agendar nele |
| 12 | Perguntar à Taissa se o Aura usa crédito de cliente, fiado e pacotes | — | Decidir se entram no piloto |

## Critério para começar o piloto

- Todos os itens acima resolvidos (o 12 decidido).
- Fechamento do Tratto bate com o do Trinks por pelo menos 7 dias seguidos.
- A Taissa consegue tocar a agenda do dia sem abrir o Trinks.

## Como trabalhar nas pendências

- Uma pendência por vez. Mostrar o que mudou e rodar `npx tsc --noEmit` antes da próxima.
- Ao terminar uma, marcar aqui com ✅ e a data.
- Não mexer em telas fora desta lista sem pedir.
