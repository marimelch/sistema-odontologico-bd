# Código-fonte do projeto

Aqui devem ficar os arquivos-fonte do projeto: HTML, CSS, Javascript, imagens, e outros necessários para o 
funcionamento do sistema.

## API local

Com Node.js 24, entre na pasta da API e instale as dependências:

```powershell
cd src/api
npm ci
Copy-Item .env.example .env
```

No `.env`, informe as credenciais e o nome do banco MySQL local. Depois,
execute `npm start` e acesse `http://127.0.0.1:3000/api/health`.
O endpoint retorna HTTP 200 quando consegue consultar o banco e HTTP 503
quando a conexão falha. A verificação usa `SELECT 1` e pode ser feita antes
da criação das tabelas do projeto, desde que o banco informado exista.

Se o MySQL local exigir uma chave pública na autenticação, copie o arquivo
`public_key.pem` do diretório de dados do servidor para
`src/api/.mysql-public-key.pem` e configure
`DB_SERVER_PUBLIC_KEY_FILE=.mysql-public-key.pem` no `.env`.
