function carregar() {
    let consultas = JSON.parse(localStorage.getItem("consultas")) || [];
    let lista = document.getElementById("lista");

    lista.innerHTML = "";

    consultas.forEach((c, index) => {

        let div = document.createElement("div");
        div.className = "card";

        div.innerHTML = `
            <strong>${c.nome}</strong><br>
            ${c.data} às ${c.hora}

            <textarea id="anotacao-${index}" placeholder="Anotações...">${c.anotacoes || ""}</textarea>

            <br>
            <button onclick="salvar(${index})">Salvar</button>
            <button onclick="remover(${index})">Excluir</button>
        `;

        lista.appendChild(div);
    });
}

function salvar(index) {
    let consultas = JSON.parse(localStorage.getItem("consultas")) || [];

    let texto = document.getElementById(`anotacao-${index}`).value;

    consultas[index].anotacoes = texto;

    localStorage.setItem("consultas", JSON.stringify(consultas));

    alert("Salvo!");
}

function remover(index) {
    let consultas = JSON.parse(localStorage.getItem("consultas")) || [];

    consultas.splice(index, 1);

    localStorage.setItem("consultas", JSON.stringify(consultas));

    carregar();
}

carregar();