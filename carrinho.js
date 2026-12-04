const CHAVE = "forTravelCarrinho";
let etapaPagamentoAberta = false;
let toastCarrinhoTimer;

const moeda = (v) =>
    v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function lerCarrinho() {
    return JSON.parse(localStorage.getItem(CHAVE)) || [];
}

function salvarCarrinho(carrinho) {
    localStorage.setItem(CHAVE, JSON.stringify(carrinho));
}


function adicionarAoCarrinho(produto) {
    const carrinho = lerCarrinho();
    const existente = carrinho.find((i) => i.id === produto.id);
    if (existente) {
        existente.qtd += 1;
    } else {
        carrinho.push({ ...produto, qtd: 1 });
    }
    salvarCarrinho(carrinho);
}

function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, (caractere) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    })[caractere]);
}

function formatarData(data) {
    return data ? data.split("-").reverse().join("/") : "";
}

function alterarQtd(id, delta) {
    let carrinho = lerCarrinho();
    const item = carrinho.find((i) => i.id === id);
    if (!item) return;
    item.qtd += delta;
    if (item.qtd <= 0) carrinho = carrinho.filter((i) => i.id !== id);
    salvarCarrinho(carrinho);
    renderizar();
}

function removerItem(id) {
    salvarCarrinho(lerCarrinho().filter((i) => i.id !== id));
    renderizar();
}

function renderizar() {
    const lista = document.getElementById("carrinho-itens");
    if (!lista) return; 

    const carrinho = lerCarrinho();
    const pagamentos = document.getElementById("pagamentos");
    document.getElementById("btn-finalizar").disabled = carrinho.length === 0;
    pagamentos.hidden = !etapaPagamentoAberta || carrinho.length === 0;

    if (carrinho.length === 0 && pagamentos) {
        etapaPagamentoAberta = false;
        pagamentos.hidden = true;
        document.getElementById("pagamento-feedback").textContent = "";
        document.querySelectorAll('input[name="forma-pagamento"]').forEach((input) => {
            input.checked = false;
        });
    }

    if (carrinho.length === 0) {
        lista.innerHTML = `<p class="carrinho-vazio">Seu carrinho está vazio.</p>`;
    } else {
        lista.innerHTML = carrinho
            .map((i) => {
                const detalhes = [
                    i.dias ? `${i.dias} ${i.dias === 1 ? "dia" : "dias"}` : "",
                    i.dataIda && i.dataVolta
                        ? `Ida: ${formatarData(i.dataIda)} · Volta: ${formatarData(i.dataVolta)}`
                        : "",
                    i.origem ? `Saindo de: ${escaparHTML(i.origem)}` : "",
                    i.adultos
                        ? `${i.adultos} ${i.adultos === 1 ? "adulto pagante" : "adultos pagantes"}`
                        : i.passageiros || "",
                    i.criancas
                        ? `${i.criancas} ${i.criancas === 1 ? "criança grátis" : "crianças grátis"} (menores de 12 anos)`
                        : "",
                ].filter(Boolean).join(" · ");

                return `
            <article class="item">
                <img src="${escaparHTML(i.imagem)}" alt="${escaparHTML(i.nome)}">
                <div class="item-info">
                    <h4>${escaparHTML(i.nome)}${i.dias ? ` - ${i.dias} ${i.dias === 1 ? "dia" : "dias"}` : ""}</h4>
                    <p>${moeda(i.preco)}</p>
                    ${detalhes ? `<p class="item-detalhes">${detalhes}</p>` : ""}
                </div>
                <div class="item-qtd">
                    <button type="button" data-acao="menos" data-id="${escaparHTML(i.id)}" aria-label="Diminuir">−</button>
                    <span>${i.qtd}</span>
                    <button type="button" data-acao="mais" data-id="${escaparHTML(i.id)}" aria-label="Aumentar">+</button>
                </div>
                <strong class="item-subtotal">${moeda(i.preco * i.qtd)}</strong>
                <button type="button" class="item-remover" data-acao="remover" data-id="${escaparHTML(i.id)}" aria-label="Remover ${escaparHTML(i.nome)}">✕</button>
            </article>`
            })
            .join("");
    }

    document.getElementById("total-itens").textContent =
        carrinho.reduce((s, i) => s + i.qtd, 0);
    document.getElementById("total-valor").textContent = moeda(
        carrinho.reduce((s, i) => s + i.preco * i.qtd, 0)
    );
}

function mostrarToastCarrinho() {
    const toast = document.getElementById("toast-carrinho");
    if (!toast) return;

    toast.hidden = false;
    window.clearTimeout(toastCarrinhoTimer);
    toastCarrinhoTimer = window.setTimeout(() => {
        toast.hidden = true;
    }, 6000);
}

document.addEventListener("click", (e) => {
   
    const add = e.target.closest(".btn-adicionar");
    if (add) {
        const dataIda = add.dataset.ida || "";
        const dataVolta = add.dataset.volta || "";
        const origem = add.dataset.origem || "";
        const adultos = Number(add.dataset.adultos) || 2;
        const criancas = Number(add.dataset.criancas) || 0;
        const chaveItem = [
            add.dataset.id,
            dataIda,
            dataVolta,
            origem,
            adultos,
            criancas,
        ].map((valor) => encodeURIComponent(valor)).join("|");

        adicionarAoCarrinho({
            id: chaveItem,
            nome: add.dataset.nome,
            preco: parseFloat(add.dataset.preco),
            imagem: add.dataset.imagem,
            dias: Number(add.dataset.dias) || 7,
            dataIda,
            dataVolta,
            origem,
            adultos,
            criancas,
        });
        mostrarToastCarrinho();
        return;
    }

    
    const btn = e.target.closest("[data-acao]");
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.acao === "mais") alterarQtd(id, 1);
    if (btn.dataset.acao === "menos") alterarQtd(id, -1);
    if (btn.dataset.acao === "remover") removerItem(id);
});

document.getElementById("fechar-toast-carrinho")?.addEventListener("click", () => {
    const toast = document.getElementById("toast-carrinho");
    if (!toast) return;
    toast.hidden = true;
    window.clearTimeout(toastCarrinhoTimer);
});

document.getElementById("btn-limpar")?.addEventListener("click", () => {
    salvarCarrinho([]);
    document.getElementById("compra-concluida").hidden = true;
    document.getElementById("pix-overlay").hidden = true;
    document.getElementById("pix-form").reset();
    document.getElementById("cartao-overlay").hidden = true;
    document.getElementById("cartao-form").reset();
    renderizar();
});

document.getElementById("fechar-compra-concluida")?.addEventListener("click", () => {
    document.getElementById("compra-concluida").hidden = true;
});

document.getElementById("btn-finalizar")?.addEventListener("click", () => {
    const carrinho = lerCarrinho();
    if (carrinho.length === 0) return;

    etapaPagamentoAberta = true;
    renderizar();
});

function concluirCompra(mensagem = "Compra concluída com sucesso!") {
    const carrinho = lerCarrinho();
    if (carrinho.length === 0) {
        renderizar();
        return;
    }

    salvarCarrinho([]);
    document.getElementById("pix-overlay").hidden = true;
    document.getElementById("pix-form").reset();
    document.getElementById("cartao-overlay").hidden = true;
    document.getElementById("cartao-form").reset();
    renderizar();
    document.querySelector("#compra-concluida span").textContent = mensagem;
    document.getElementById("compra-concluida").hidden = false;
}

function cpfValido(valor) {
    const cpf = valor.replace(/\D/g, "");
    if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

    for (let digito = 9; digito <= 10; digito += 1) {
        let soma = 0;
        for (let indice = 0; indice < digito; indice += 1) {
            soma += Number(cpf[indice]) * (digito + 1 - indice);
        }
        let verificador = (soma * 10) % 11;
        if (verificador === 10) verificador = 0;
        if (verificador !== Number(cpf[digito])) return false;
    }

    return true;
}

function atualizarParcelasCartao() {
    const total = lerCarrinho().reduce((soma, item) => soma + item.preco * item.qtd, 0);
    const seletorParcelas = document.getElementById("cartao-parcelas");
    seletorParcelas.replaceChildren();

    for (let parcelas = 4; parcelas <= 12; parcelas += 1) {
        const opcao = document.createElement("option");
        opcao.value = String(parcelas);
        opcao.textContent = `${parcelas}x de ${moeda(total / parcelas)} sem juros`;
        seletorParcelas.append(opcao);
    }

    document.getElementById("cartao-total").textContent = moeda(total);
}

function validarCpfCampo(idCampo) {
    const campo = document.getElementById(idCampo);
    const cpf = campo.value.trim();
    if (!cpf) {
        window.alert("Preencha o CPF para continuar.");
        campo.focus();
        return false;
    }
    if (!cpfValido(cpf)) {
        window.alert("Informe um CPF válido.");
        campo.focus();
        return false;
    }
    return true;
}

document.getElementById("btn-selecionar")?.addEventListener("click", () => {
    const pagamentoSelecionado = document.querySelector('input[name="forma-pagamento"]:checked');
    if (!pagamentoSelecionado) {
        document.getElementById("pagamento-feedback").textContent =
            "Selecione uma forma de pagamento.";
        return;
    }

    document.getElementById("pagamento-feedback").textContent = "";
    if (pagamentoSelecionado.value === "Pix") {
        const overlayPix = document.getElementById("pix-overlay");
        overlayPix.hidden = false;
        document.getElementById("pix-cpf").focus();
        return;
    }

    if (pagamentoSelecionado.value === "Cartão de crédito") {
        atualizarParcelasCartao();
        document.getElementById("cartao-overlay").hidden = false;
        document.getElementById("cartao-cpf").focus();
        return;
    }

    concluirCompra();
});

document.getElementById("pix-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (validarCpfCampo("pix-cpf")) concluirCompra("Compra concluida com sucesso via Pix!");
});

document.getElementById("fechar-pix")?.addEventListener("click", () => {
    document.getElementById("pix-overlay").hidden = true;
    document.getElementById("pix-form").reset();
});

document.getElementById("cartao-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!validarCpfCampo("cartao-cpf")) return;

    const numeroCartao = document.getElementById("cartao-numero").value.replace(/\D/g, "");
    if (numeroCartao.length !== 16) {
        window.alert("Número de cartão inválido. Informe 16 dígitos.");
        document.getElementById("cartao-numero").focus();
        return;
    }

    const parcelas = document.getElementById("cartao-parcelas").value;
    concluirCompra(`Compra concluída com sucesso no cartão em ${parcelas}x!`);
});

document.getElementById("fechar-cartao")?.addEventListener("click", () => {
    document.getElementById("cartao-overlay").hidden = true;
    document.getElementById("cartao-form").reset();
});

document.querySelectorAll('input[name="forma-pagamento"]').forEach((input) => {
    input.addEventListener("change", () => {
        document.getElementById("pagamento-feedback").textContent = "";
    });
});

renderizar();

new window.VLibras.Widget(
    'https://vlibras.gov.br/app'
);