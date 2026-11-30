$(document).ready(function () {

    const users = {
        "usuario44": "user1234"
    };

    $("#loginForm").submit(function (event) {

        event.preventDefault();

        let username = $("#username").val().trim();
        let password = $("#password").val().trim();

        if (username === "" || password === "") {

            Swal.fire({
                icon: "warning",
                title: "Atenção!",
                text: "Preencha todos os campos.",
                confirmButtonColor: "#1e3a8a"
            });

            return;
        }

        if (users[username] && users[username] === password) {

            localStorage.setItem("usuarioLogado", username);

            Swal.fire({
                icon: "success",
                title: "Login bem-sucedido!",
                text: "Redirecionando...",
                showConfirmButton: false,
                timer: 1500
            }).then(() => {

                window.location.href = "pagina_cliente.html";

            });

        } else {

            Swal.fire({
                icon: "error",
                title: "Erro!",
                text: "Usuário ou senha incorretos.",
                confirmButtonColor: "#1e3a8a"
            });

        }

    });

    $(".btn-google").click(function () {

        Swal.fire({
            icon: "info",
            title: "Login com Google",
            text: "Funcionalidade ainda não implementada.",
            confirmButtonColor: "#1e3a8a"
        });

    });

    $(".forgot-password a").click(function (event) {

        event.preventDefault();

        Swal.fire({
            title: "Recuperar senha",
            input: "email",
            inputLabel: "Digite seu e-mail cadastrado",
            inputPlaceholder: "exemplo@email.com",
            confirmButtonText: "Enviar",
            confirmButtonColor: "#1e3a8a",
            showCancelButton: true,
            cancelButtonText: "Cancelar"

        }).then((result) => {

            if (result.isConfirmed && result.value) {

                Swal.fire({
                    icon: "success",
                    title: "Enviado!",
                    text: "As instruções foram enviadas para seu e-mail.",
                    confirmButtonColor: "#1e3a8a"
                });

            }

        });

    });

    $(".new-user a").click(function (event) {

        event.preventDefault();

        Swal.fire({
            title: "Criar conta",
            html:
                '<input id="newUser" class="swal2-input" placeholder="Novo usuário">' +
                '<input id="newPassword" type="password" class="swal2-input" placeholder="Nova senha">',

            confirmButtonText: "Cadastrar",
            confirmButtonColor: "#1e3a8a",

            showCancelButton: true,
            cancelButtonText: "Cancelar",

            preConfirm: () => {

                const newUser = document.getElementById("newUser").value.trim();
                const newPassword = document.getElementById("newPassword").value.trim();

                if (!newUser || !newPassword) {

                    Swal.showValidationMessage("Preencha todos os campos.");
                    return false;

                }

                if (users[newUser]) {

                    Swal.showValidationMessage("Esse usuário já existe.");
                    return false;

                }

                users[newUser] = newPassword;

                return true;

            }

        }).then((result) => {

            if (result.isConfirmed) {

                Swal.fire({
                    icon: "success",
                    title: "Conta criada!",
                    text: "Agora você já pode fazer login.",
                    confirmButtonColor: "#1e3a8a"
                });

            }

        });

    });

});