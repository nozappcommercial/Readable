// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { comeUtente, creaDb } from "./db";

const U = "00000000-0000-0000-0000-000000000001";
let db: PGlite;
let scaffale: string;

async function libro(titolo: string, pagine = 200, disposizione = "verticale") {
  const b = await db.query<{ id: string }>(`insert into public.books (title, page_count) values ($1, $2) returning id`, [titolo, pagine]);
  const r = await db.query<{ id: string }>(`select public.metti_libro($1, 'to_read', $2, null) as id`, [b.rows[0].id, scaffale]);
  const id = r.rows[0].id;
  if (disposizione !== "verticale") await db.query(`update public.user_books set disposizione = $1 where id = $2`, [disposizione, id]);
  return id;
}

async function righe() {
  const r = await db.query<{ title: string; position: number; disposizione: string; pila_ordine: number | null; pila_id: string | null; inclinazione: number | null }>(
    `select b.title, ub.position, ub.disposizione, ub.pila_ordine, ub.pila_id, ub.inclinazione
     from public.user_books ub join public.books b on b.id = ub.book_id
     where ub.shelf_id = $1 order by ub.position, ub.pila_ordine nulls first`,
    [scaffale],
  );
  return r.rows;
}

describe("RPC disposizioni", () => {
  beforeEach(async () => {
    db = await creaDb();
    await db.query(`insert into auth.users (id, email) values ($1, 'a@example.com')`, [U]);
    await comeUtente(db, U);
    scaffale = (await db.query<{ id: string }>(`select id from public.shelves where user_id = $1`, [U])).rows[0].id;
  }, 30000);

  it("impila crea la pila: un solo posto, ordine dall'alto", async () => {
    const a = await libro("A");
    const b = await libro("B", 200, "sdraiato");
    const c = await libro("C");
    await db.query(`select public.impila($1, $2)`, [c, b]);
    const r = await righe();
    expect(r.map((x) => [x.title, x.position, x.disposizione, x.pila_ordine])).toEqual([
      ["A", 1, "verticale", null],
      ["C", 2, "pila", 0],
      ["B", 2, "pila", 1],
    ]);
    void a;
  });

  it("impila rifiuta il settimo libro (massimo 6 per pila)", async () => {
    const base = await libro("Base", 50, "sdraiato");
    for (let i = 0; i < 5; i++) await db.query(`select public.impila($1, $2)`, [await libro(`L${i}`, 50), base]);
    const n = (await db.query<{ n: number }>(`select count(*)::int as n from public.user_books where pila_id is not null`)).rows[0].n;
    expect(n).toBe(6);
    const settimo = await libro("Settimo", 50);
    await expect(db.query(`select public.impila($1, $2)`, [settimo, base])).rejects.toThrow(/pila_piena/);
  });

  it("impila rifiuta una pila più alta del ripiano (178 px)", async () => {
    const base = await libro("Base", 900, "sdraiato"); // 56 px
    await db.query(`select public.impila($1, $2)`, [await libro("B", 900), base]); // 112
    await db.query(`select public.impila($1, $2)`, [await libro("C", 900), base]); // 168
    await expect(db.query(`select public.impila($1, $2)`, [await libro("D", 900), base])).rejects.toThrow(/pila_piena/);
  });

  it("riordina_pila e sciogli_pila", async () => {
    const base = await libro("Base", 200, "sdraiato");
    const x = await libro("X");
    const y = await libro("Y");
    await db.query(`select public.impila($1, $2)`, [x, base]);
    await db.query(`select public.impila($1, $2)`, [y, base]);
    const pila = (await db.query<{ pila_id: string }>(`select pila_id from public.user_books where id = $1`, [base])).rows[0].pila_id;
    await db.query(`select public.riordina_pila($1, $2)`, [pila, [base, x, y]]);
    expect((await righe()).map((r) => r.title)).toEqual(["Base", "X", "Y"]);
    await db.query(`select public.sciogli_pila($1)`, [pila]);
    const dopo = await righe();
    expect(dopo.map((r) => [r.title, r.disposizione, r.position])).toEqual([
      ["Y", "sdraiato", 1],
      ["X", "sdraiato", 2],
      ["Base", "sdraiato", 3],
    ]);
  });

  it("un inclinato senza vicino in piedi torna verticale quando il vicino si sposta", async () => {
    const a = await libro("A");
    const b = await libro("B");
    await db.query(`select public.imposta_disposizione($1, 'inclinato', 12::smallint)`, [a]);
    expect((await righe())[0].disposizione).toBe("inclinato");
    // B (il vicino a destra) va all'inizio: A resta senza appoggio a destra.
    await db.query(`select public.sposta_libro($1, $2, 1)`, [b, scaffale]);
    const r = await righe();
    expect(r.map((x) => [x.title, x.disposizione])).toEqual([
      ["B", "verticale"],
      ["A", "verticale"],
    ]);
  });

  it("imposta_disposizione rifiuta un inclinato senza appoggio", async () => {
    const a = await libro("A");
    await libro("B", 200, "sdraiato");
    await expect(db.query(`select public.imposta_disposizione($1, 'inclinato', 12::smallint)`, [a])).rejects.toThrow(/senza_appoggio/);
  });

  it("sposta_libro di un libro in pila lo stacca; con tutta_la_pila sposta la pila", async () => {
    await libro("A");
    const base = await libro("Base", 200, "sdraiato");
    const x = await libro("X");
    await db.query(`select public.impila($1, $2)`, [x, base]);
    await db.query(`select public.sposta_libro($1, $2, 1, true)`, [x, scaffale]);
    expect((await righe()).map((r) => [r.title, r.position])).toEqual([["X", 1], ["Base", 1], ["A", 2]]);
    await db.query(`select public.sposta_libro($1, $2, 3)`, [x, scaffale]);
    expect((await righe()).map((r) => [r.title, r.position, r.disposizione])).toEqual([
      ["Base", 1, "sdraiato"],
      ["A", 2, "verticale"],
      ["X", 3, "verticale"],
    ]);
  });
});
