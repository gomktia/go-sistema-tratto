# Tratto

CRM e agenda para salões de beleza (Next.js 16 + React 19 + Supabase). Primeiro cliente: Salão Aura.
O Tratto está sendo construído como espelho funcional do Trinks antes de qualquer melhoria.

## Antes de codar

Leia `docs/PENDENCIAS-PILOTO.md`. Ele tem o estado atual, a lista de pendências do piloto em ordem
e o teste de aceite de cada uma. Trabalhe só nessas pendências, uma por vez, a menos que o pedido seja outro.
Ao concluir uma, marque-a no arquivo com ✅ e a data.

## Comandos

- `npm run dev`: servidor local em http://localhost:3000
- `npx tsc --noEmit`: checagem de tipos (rodar depois de cada mudança)
- `npm run build`: build de produção

## Regras

- Paridade com o Trinks antes de inovação. Copiar a função, nunca o código, os textos ou o visual do Trinks.
- Toda tabela tem `tenant_id`; não quebrar o isolamento por salão (RLS).
- Migrations novas vão em `supabase/migrations/`.
- Nunca commitar `.env.local` nem chaves `service_role`.
