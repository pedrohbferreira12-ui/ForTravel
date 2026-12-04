const formBusca = document.getElementById("form-busca");

if (formBusca) {
    const campoDestino = document.getElementById("destino");
    const campoOrigem = document.getElementById("origem");
    const campoIda = document.getElementById("ida");
    const campoVolta = document.getElementById("volta");
    const campoPassageiros = document.getElementById("passageiros");
    const campoCriancas = document.getElementById("criancas");
    const cardsDestino = document.querySelectorAll(".destino-card");
    const contagemResultados = document.getElementById("resultado-contagem");
    const mensagemSemResultados = document.getElementById("sem-resultados");
    const formatarMoeda = new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
    });

    campoIda.addEventListener("input", () => campoVolta.setCustomValidity(""));
    campoVolta.addEventListener("input", () => campoVolta.setCustomValidity(""));

    formBusca.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const destinoSelecionado = campoDestino.value;
        const origem = campoOrigem.value.trim();
        const dataIdaISO = campoIda.value;
        const dataVoltaISO = campoVolta.value;
        const dataIdaPartes = dataIdaISO.split("-").map(Number);
        const dataVoltaPartes = dataVoltaISO.split("-").map(Number);
        const dataIdaUTC = Date.UTC(dataIdaPartes[0], dataIdaPartes[1] - 1, dataIdaPartes[2]);
        const dataVoltaUTC = Date.UTC(dataVoltaPartes[0], dataVoltaPartes[1] - 1, dataVoltaPartes[2]);
        const dias = Math.round((dataVoltaUTC - dataIdaUTC) / 86400000);
        if (dias < 1) {
            campoVolta.setCustomValidity("A data de volta deve ser posterior à data de ida.");
            campoVolta.reportValidity();
            return;
        }

        const dataIda = dataIdaISO.split("-").reverse().join("/");
        const dataVolta = dataVoltaISO.split("-").reverse().join("/");
        const adultos = Number(campoPassageiros.value);
        const criancas = Number(campoCriancas.value);
        let totalResultados = 0;

        cardsDestino.forEach((card) => {
            const botao = card.querySelector(".btn-adicionar");
            const precoDiario = Number(botao.dataset.precoDiaria);
            const preco = precoDiario * dias * adultos;
            botao.dataset.preco = String(preco);
            botao.dataset.dias = String(dias);
            botao.dataset.ida = dataIdaISO;
            botao.dataset.volta = dataVoltaISO;
            botao.dataset.origem = origem;
            botao.dataset.adultos = String(adultos);
            botao.dataset.criancas = String(criancas);

            const exibicaoPreco = card.querySelector("[data-preco-display]");
            exibicaoPreco.textContent =
                `${formatarMoeda.format(preco)} para ${adultos} ${adultos === 1 ? "adulto" : "adultos"} · ${dias} ${dias === 1 ? "dia" : "dias"}${criancas ? ` · ${criancas} ${criancas === 1 ? "criança grátis" : "crianças grátis"}` : ""}`;

            const corresponde =
                destinoSelecionado === "todos" ||
                card.dataset.destino === destinoSelecionado;
            card.hidden = !corresponde;

            if (!corresponde) return;
            totalResultados += 1;

            const linkConsulta = card.querySelector(".link-consulta");
            const nomeDestino = card.querySelector("h3").textContent.trim();
            const mensagem = [
                `Olá! Tenho interesse em uma viagem para ${nomeDestino}.`,
                `Saindo de: ${origem}.`,
                `Ida: ${dataIda}.`,
                `Volta: ${dataVolta}.`,
                `Adultos pagantes: ${adultos}.`,
                `Crianças menores de 12 anos (gratuitas): ${criancas}.`,
            ].join("\n");

            linkConsulta.href =
                `https://wa.me/5511981765432?text=${encodeURIComponent(mensagem)}`;
        });

        contagemResultados.textContent =
            `${totalResultados} ${totalResultados === 1 ? "destino" : "destinos"}`;
        mensagemSemResultados.hidden = totalResultados > 0;
    });
}
new window.VLibras.Widget(
    'https://vlibras.gov.br/app'
);