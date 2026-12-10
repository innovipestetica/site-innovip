/**
 * Datas: o banco guarda timestamptz (UTC); o painel edita e exibe em
 * America/Sao_Paulo. Valores: centavos inteiros de BRL.
 */
export const TIME_ZONE = "America/Sao_Paulo";

/** Deslocamento (minutos) do fuso para um instante: ex. -180 para UTC-3. */
function offsetMinutes(instant: Date, timeZone = TIME_ZONE): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - instant.getTime()) / 60000);
}

/** ISO (UTC) → valor de <input type="datetime-local"> em São Paulo. */
export function utcToLocalInput(iso: string | undefined | null, timeZone = TIME_ZONE): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const shifted = new Date(date.getTime() + offsetMinutes(date, timeZone) * 60000);
  return shifted.toISOString().slice(0, 16);
}

/** Valor de <input type="datetime-local"> (horário de São Paulo) → ISO com offset. */
export function localInputToUtc(local: string, timeZone = TIME_ZONE): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return undefined;
  const naiveUtc = new Date(`${local}:00Z`);
  // Duas passadas cobrem mudanças de horário (o Brasil não tem horário de
  // verão desde 2019, mas o cálculo não depende disso).
  let instant = new Date(naiveUtc.getTime() - offsetMinutes(naiveUtc, timeZone) * 60000);
  instant = new Date(naiveUtc.getTime() - offsetMinutes(instant, timeZone) * 60000);
  return instant.toISOString();
}

/** "1.234,56" / "1234.56" / "R$ 99,90" → centavos; vazio → undefined; inválido → null. */
export function parseBrlToCents(input: string): number | undefined | null {
  const raw = input.replace(/\s|R\$/g, "");
  if (raw === "") return undefined;
  let normalized = raw;
  if (/,\d{1,2}$/.test(raw)) normalized = raw.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(raw)) normalized = raw.replace(/\./g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const cents = Math.round(Number(normalized) * 100);
  return Number.isSafeInteger(cents) ? cents : null;
}

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatCents(cents: number | undefined | null): string {
  return cents === undefined || cents === null ? "" : brl.format(cents / 100);
}

/** Centavos → texto editável ("199,90"). */
export function centsToInput(cents: number | undefined | null): string {
  if (cents === undefined || cents === null) return "";
  return (cents / 100).toFixed(2).replace(".", ",");
}

/** Telefone salvo como 55 + DDD + número → "(11) 99999-9999" / "(11) 3333-4444". */
export function formatPhone(digits: string): string {
  const local = digits.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
  if (local.length < 10) return digits;
  const ddd = local.slice(0, 2);
  const rest = local.slice(2);
  return rest.length === 9 ? `(${ddd}) ${rest.slice(0, 5)}-${rest.slice(5)}` : `(${ddd}) ${rest.slice(0, 4)}-${rest.slice(4)}`;
}

export type AddressParts = {
  street?: string;
  number?: string;
  complement?: string;
  district?: string;
  city?: string;
  state?: string;
  postal_code?: string;
};

/**
 * Partes do endereço das Configurações, na ordem de leitura:
 * "Rua X, 123", "Sala 4", "Bairro", "São Paulo – SP", "CEP 00000-000".
 * Só o que está preenchido (nada inventado).
 */
export function addressParts(address: AddressParts | undefined | null): string[] {
  if (!address) return [];
  const a = address;
  const cep = a.postal_code?.replace(/^(\d{5})-?(\d{3})$/, "$1-$2");
  return [
    a.street ? `${a.street}${a.number ? `, ${a.number}` : ""}` : undefined,
    a.complement,
    a.district,
    a.city ? `${a.city}${a.state ? ` – ${a.state}` : ""}` : undefined,
    cep ? `CEP ${cep}` : undefined,
  ].filter((part): part is string => !!part && part.trim() !== "");
}

/** Endereço em uma linha (separador configurável: ", " no rodapé, " · " em blocos). */
export function formatAddress(address: AddressParts | undefined | null, separator = ", "): string {
  return addressParts(address).join(separator);
}
