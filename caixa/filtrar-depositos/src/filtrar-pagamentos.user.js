// ==UserScript==
// @name         Caixa - filtrar linhas inválidas no extrato da caixa
// @namespace    https://github.com/4Vara
// @version      1.0
// @description  Filtra as linhas cujos valores não foram pagos em extratos no site da caixa, também imprime o extrato sem essas linhas
// @author       Leonardo
// @match        https://depositojudicial.caixa.gov.br/sigsj_internet/acesso-restrito/contas/consulta/consulta-avancada/index.xhtml
// @updateURL    https://raw.githubusercontent.com/prfoz04/tampermonkey/main/caixa/filtrar-depositos/src/filtrar-pagamentos.user.js
// @downloadURL  https://raw.githubusercontent.com/prfoz04/tampermonkey/main/caixa/filtrar-depositos/src/filtrar-pagamentos.user.js
// @run-at       document-idle
// ==/UserScript==

(async function () {
    //usa esse objeto como referência para saber se está na página correta
    const objetoAlvo = ".icone a .hand.noBorder"

    /**
     * tenta encontrar a tabela de depósitos, caso não encontre retorna null
     * @return {HTMLElement | null}
     */
    function getTabela() {
        for (const tr of document.querySelectorAll("tr")) {
            if (tr.textContent.includes("Depósito"))
                return tr.parentElement
        }
        return null
    }

    /**
     * busca todas as páginas e coloca todas na inicial
     */
    async function setTabelaCompleta() {
        var carregamento = getElementoCarregamento()
        if (carregamento) {
            await esperarElementoDesaparecer(carregamento)
        }
        const tabelas = []
        let pagina = 1
        let volta = false
        
        /**
         * @type {HTMLElement}
         */
        let botaoProximo
        /**
         * @type {HTMLElement}
         */
        let botaoAnterior
        //salva a tabela e depois limpa ela
        while (possuiProximaPagina()) {
            if (botaoProximo) {
                botaoProximo.click()
                pagina++
            } else if (botaoAnterior) {
                botaoAnterior.click()
                pagina--
            }

            carregamento = getElementoCarregamento()
            if (carregamento) {
                await esperarElementoDesaparecer(carregamento)
            }

            var tabelaAtual = getTabela()
            if (tabelaAtual && pagina > 1) {
                await filtrarTabela(tabelaAtual)
                tabelas.push(tabelaAtual)
                tabelaAtual.remove()
            }
        }

        //filtra a pagina 1
        const pagina1 = getTabela()
        await filtrarTabela(pagina1)

        //insere as linhas na pagina um
        if (pagina === 1 && tabelas.length > 0) {
            for (const tabela of tabelas) {
                for (const tr of tabela.querySelectorAll("tr")) {
                    pagina1.appendChild(tr)
                }
            }
        }

        //remove o botao de próxima página, caso exista
        if (botaoProximo) {
            botaoProximo.closest("table").remove()
        }

        function possuiProximaPagina() {
            botaoProximo = null
            botaoAnterior = null

            for (const td of document.querySelectorAll("td")) {
                if (td.textContent.includes("Próximo")) {
                    botaoProximo = td.querySelector("span")
                    return !volta
                }
            }
            for (const td of document.querySelectorAll("td")) {
                if (td.textContent.includes("Anterior")) {
                    botaoAnterior = td.querySelector("span")
                    volta = true
                    return true
                }
            }
            return false
        }
    }

    /**
     * Filtra a tabela deixando só os depósitos pagos
     * @param {HTMLElement} tabela 
     */
    async function filtrarTabela(tabela) {
        const botoesComprovante = tabela.querySelectorAll("a");
        const regexCodigo = /CEF\d+( )*(\d+.)*\d{3},\d{2}[A-Z]*/;

        const fecharGuiaAtual = () => {
            const botoes = Array.from(document.querySelectorAll("span.icon.icon-closethick")).filter((el) => estaVisivelNaTela(el, false));
            const alvo = botoes[botoes.length - 1];
            if (alvo) {
                alvo.click();
            }
        };

        for (let i = 0; i < botoesComprovante.length; i++) {
            let carregamento = getElementoCarregamento();
            if (carregamento) {
                await esperarElementoDesaparecer(carregamento, { checkViewport: false });
            }

            botoesComprovante[i].click();

            carregamento = getElementoCarregamento();
            if (carregamento) {
                await esperarElementoDesaparecer(carregamento, { checkViewport: false });
            }

            const preEl = document.querySelector("pre");
            const textoComprovante = preEl ? preEl.textContent : "";

            if (!regexCodigo.test(textoComprovante)) {
                botoesComprovante[i].closest("tr")?.remove();
            }

            fecharGuiaAtual();

            carregamento = getElementoCarregamento();
            if (carregamento) {
                await esperarElementoDesaparecer(carregamento, { checkViewport: false });
            }
        }
    }

    /**
     * busca o elemento de carregamento da tela, caso exista
     * @return {HTMLElement | null}
     */
    function getElementoCarregamento() {
        for (const td of document.querySelectorAll("td")) 
            if (td.textContent.includes("Aguarde..."))
                return td
        return null
    }

    async function main() {
        const elementoCarregamento = getElementoCarregamento()
        if (elementoCarregamento) {
            await esperarElementoDesaparecer(elementoCarregamento)
        }
        console.log("Página correta, iniciando script...")
        await setTabelaCompleta()
        insereBotao()
    }

    //verifica se esta na página correta
    const observer = new MutationObserver(async () => {
        if (document.querySelector(objetoAlvo)) {
            observer.disconnect()
            await main()
        }
    })

    observer.observe(document.body, { childList: true, subtree: true })

   function insereBotao() {
        const containerAlvo = getTabela()?.closest("div");
        if (!containerAlvo) return;

        const div = document.createElement("div");
        div.style.display = "flex";
        div.style.justifyContent = "flex-end"; // alinha o conteúdo à direita
        div.style.padding = "4px 2px";

        const botao = document.createElement("span");
        botao.textContent = "Extrato";
        botao.role = "button";
        botao.tabIndex = 0;
        botao.onclick = extrato;

        // Aparência de botão
        botao.style.border = "1px solid #000";
        botao.style.borderRadius = "4px";
        botao.style.padding = "4px 10px";
        botao.style.backgroundColor = "#f0f0f0";
        botao.style.color = "#000";
        botao.style.cursor = "pointer";
        botao.style.userSelect = "none";
        botao.style.fontSize = "14px";

        // Feedback visual simples ao passar o mouse
        botao.onmouseenter = () => {
            botao.style.backgroundColor = "#e2e2e2";
        };
        botao.onmouseleave = () => {
            botao.style.backgroundColor = "#f0f0f0";
        };

        div.appendChild(botao);
        containerAlvo.appendChild(div);
}

    function extrato() {

    }

/**
 * Aguarda até que o elemento deixe de existir no DOM, fique oculto
 * ou saia da área visível da tela (viewport).
 *
 * @param {string|Element} target - Seletor CSS ou elemento DOM.
 * @param {Object} [options]
 * @param {number} [options.timeout=10000] - Tempo máximo em ms antes de rejeitar.
 * @param {boolean} [options.checkViewport=true] - Considera sair da tela (scroll) como "desaparecer".
 * @returns {Promise<void>}
 */
function esperarElementoDesaparecer(target, options = {}) {
  const { timeout = 10000, checkViewport = true } = options;

  return new Promise((resolve, reject) => {
    const el =
      typeof target === "string" ? document.querySelector(target) : target;

    // Se já não existe ou já está oculto/fora da tela, resolve imediatamente
    if (!el || !estaVisivelNaTela(el, checkViewport)) {
      resolve();
      return;
    }

    let timer = null;
    let mutationObserver = null;
    let intersectionObserver = null;

    const limparEFinalizar = (fn, arg) => {
      clearTimeout(timer);
      mutationObserver?.disconnect();
      intersectionObserver?.disconnect();
      fn(arg);
    };

    const verificarEstado = () => {
      if (!document.body.contains(el) || !estaVisivelNaTela(el, checkViewport)) {
        limparEFinalizar(resolve);
      }
    };

    // Observa remoção do DOM e mudanças de estilo/classe/atributos
    mutationObserver = new MutationObserver(verificarEstado);
    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["style", "class", "hidden"],
    });

    // Observa se o elemento saiu da viewport (ex.: rolou a página ou mudou de aba/posição)
    if (checkViewport && "IntersectionObserver" in window) {
      intersectionObserver = new IntersectionObserver((entries) => {
        const entry = entries[0];
        if (!entry || !entry.isIntersecting) {
          verificarEstado();
        }
      });
      intersectionObserver.observe(el);
    }

    if (timeout > 0) {
      timer = setTimeout(() => {
        limparEFinalizar(
          reject,
          new Error("Tempo esgotado aguardando o elemento desaparecer.")
        );
      }, timeout);
    }
  });
}

function estaVisivelNaTela(el, checkViewport) {
  if (!el || !document.body.contains(el)) return false;

  const style = window.getComputedStyle(el);
  if (
    style.display === "none" ||
    style.visibility === "hidden" ||
    parseFloat(style.opacity) === 0
  ) {
    return false;
  }

  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) {
    return false;
  }

  if (checkViewport) {
    const foraDaTela =
      rect.bottom <= 0 ||
      rect.top >= window.innerHeight ||
      rect.right <= 0 ||
      rect.left >= window.innerWidth;

    if (foraDaTela) return false;
  }

  return true;
}

})();
