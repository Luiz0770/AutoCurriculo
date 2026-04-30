/**
 * Helper para preencher comboboxes (autocomplete customizado) da Gupy.
 *
 * O DOM da Gupy renderiza o dropdown só depois que o input recebe foco/click.
 * Os <li> do dropdown têm um atributo `data-key` que identifica a opção.
 * Apenas digitar texto no input NÃO salva o valor — é obrigatório clicar no <li>.
 */

const DROPDOWN_TIMEOUT_MS = 2000;
const POLL_INTERVAL_MS = 50;

/** Espera o seletor aparecer no DOM ou resolve com `null` após o timeout. */
function waitForElement<T extends Element>(
  selector: string,
  timeoutMs: number = DROPDOWN_TIMEOUT_MS,
): Promise<T | null> {
  const existing = document.querySelector<T>(selector);
  if (existing) return Promise.resolve(existing);

  return new Promise((resolve) => {
    const start = Date.now();
    const interval = window.setInterval(() => {
      const el = document.querySelector<T>(selector);
      if (el) {
        window.clearInterval(interval);
        resolve(el);
        return;
      }
      if (Date.now() - start >= timeoutMs) {
        window.clearInterval(interval);
        resolve(null);
      }
    }, POLL_INTERVAL_MS);
  });
}

/**
 * Abre o combobox identificado por `inputId`, clica no <li data-key={dataKey}>
 * que aparece no dropdown e valida que a seleção foi aplicada.
 *
 * Retorna `true` somente se o <li> foi encontrado e clicado, e o dropdown
 * fechou + o input ficou populado (sinal de que a Gupy aceitou a seleção).
 *
 * Importante: chamar SEMPRE em série (`await` antes da próxima chamada).
 * Chamadas paralelas para campos diferentes disputam o foco e quebram a seleção.
 */
export async function fillGupyCombobox(
  inputId: string,
  dataKey: string,
): Promise<boolean> {
  const input = document.getElementById(inputId);
  if (!(input instanceof HTMLInputElement)) return false;

  // 1. Abre o dropdown — alguns comboboxes React reagem a focus, outros a click.
  input.focus();
  input.click();

  // 2. Espera o <li[data-key]> renderizar.
  const liSelector = `li[data-key="${CSS.escape(dataKey)}"]`;
  const li = await waitForElement<HTMLLIElement>(liSelector);
  if (!li) {
    input.blur();
    return false;
  }

  // 3. Clica na opção.
  li.click();

  // 4. Validação: o <li> some do DOM (dropdown fechou) e input está populado.
  const stillThere = document.querySelector(liSelector);
  const accepted = !stillThere && input.value.trim().length > 0;

  input.blur();
  return accepted;
}
