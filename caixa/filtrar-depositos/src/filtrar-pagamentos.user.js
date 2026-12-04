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

    function main() {
        console.log("Página correta, iniciando script...")
        console.log(getTabela().innerHTML)
    }

    //verifica se está na página correta
    if (document.querySelector(objetoAlvo)) {
        main()
        return
    }

    const observer = new MutationObserver(() => {
        if (document.querySelector(objetoAlvo)) {
            observer.disconnect()
            main()
        }
    })

    observer.observe(document.body, { childList: true, subtree: true })

    function insereBotao() {
        var tbody = document.querySelector(objetoAlvo)
        while (tbody.tagName !== "TBODY") {
            tbody = tbody.parentElement
        }
        const tr = document.createElement("tr")
        tr.innerHTML = `
            <td></td>
            <td></td>
            <td></td>
            <td></td>
            <td></td>
            <td><button>Imprimir Extrato</button></td>
        `
    }

    function extrato() {

    }

})();
