# Tratto

CRM e agenda para salões de beleza (Next.js 16 + React 19 + Supabase). Primeiro cliente: Salão Aura.
O Tratto está sendo construído como espelho funcional do Trinks antes de qualquer melhoria.

## Antes de codar

Leia `docs/PENDENCIAS-PILOTO.md`. Ele tem o estado atual, a lista de pendências do piloto em ordem
e o teste de aceite de cada uma. Trabalhe só nessas pendências, uma por vez, a menos que o pedido seja outro.
Ao concluir uma, marque-a no arquivo com ✅ e a data.

## Comandos

- `npm run dev`: servidor local em http://localhost:3000
- `npm run check`: lint + tipos + nomes de tabela. **Rodar antes de todo commit; só commitar com tudo passando.**
- `npm run build`: build de produção

## Antes de commitar (obrigatório)

1. `npm run check` sem nenhum erro. É a mesma checagem do CI; se falhar aqui, o PR vai falhar no GitHub.
2. Nunca declarar componente dentro de outro componente (regra `react-hooks/static-components`).
   Declare no topo do arquivo e passe o que precisar por props.
3. Toda chamada `supabase.from("tabela")` precisa usar uma tabela que existe em `supabase/`.
   Antes de escrever o nome, confira na migration. Tabela nova = migration nova em `supabase/migrations/`.
4. Não usar `git push --no-verify` nem `eslint-disable` para fazer a checagem passar; corrigir a causa.

## Regras

- Paridade com o Trinks antes de inovação. Copiar a função, nunca o código, os textos ou o visual do Trinks.
- Toda tabela tem `tenant_id`; não quebrar o isolamento por salão (RLS).
- Migrations novas vão em `supabase/migrations/`.
- Nunca commitar `.env.local` nem chaves `service_role`.
