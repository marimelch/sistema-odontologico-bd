# 2. Especificações do Projeto

Pré-requisitos: <a href="1-Contexto.md"> Documentação de Contexto</a>

> Apresente uma visão geral do que será abordado nesta parte do documento, enumerando as técnicas e/ou ferramentas utilizadas para realizar a especificações do projeto.

## 2.1 Personas

**Persona 1**  
**Nome:** Ana Clara Costa Pires
**Idade:** 35 anos  
**Profissão:** Cirurgiã Dentista e proprietária
**Perfil:** Ana é responsável pela gestão e pelos atendimentos da clínica, conciliando funções administrativas e operacionais no dia a dia. Com uma rotina bastante corrida, ela valoriza organização e praticidade, mas ainda utiliza métodos tradicionais como papel e planilhas para controlar agendamentos, finanças e prontuários. Apesar de já ter tentado implementar um sistema digital anteriormente, encontrou dificuldades financeiras para mantê-lo. Atualmente, busca uma solução acessível e eficiente que centralize as informações da clínica, reduza o retrabalho e otimize o tempo gasto com tarefas administrativas.

**Persona 2**  
**Nome:** Julia Ribeiro
**Idade:** 28 anos 
**Profissão:** Auxiliar administrativa de clínica odontológica
**Perfil:** Julia é responsável pelo atendimento aos pacientes e organização da agenda da clínica. Seu dia é bastante dinâmico, lidando com marcações, remarcações e controle de informações dos pacientes. Ela utiliza papel e ferramentas como o Google Agenda, o que às vezes gera confusão ou retrabalho, principalmente em dias mais movimentados. Juliana valoriza ferramentas simples, rápidas e intuitivas, que facilitem o agendamento e evitem erros. Busca um sistema que ajude a organizar melhor os horários, acessar informações rapidamente e tornar o atendimento mais ágil e profissional.


---
#### ⚠️ **ATENÇÃO**
Os quadros abaixo devem ser preenchidos com os **requisitos funcionais e não funcionais** específicos do sistema que está sendo desenvolvido.  

✅ **Importante:**  
- Não existe número mínimo obrigatório de requisitos.  
- Será avaliado se **todos os requisitos funcionais propostos** foram **efetivamente desenvolvidos** até a entrega final.
- Cada requisito deve ser claro, único e representar uma característica da sua solução.
--- 



### 2.2 REQUISITOS FUNCIONAIS

> Preencha a tabela abaixo com os requisitos funcionais que **detalham as funcionalidades que seu sistema deverá oferecer**.  
> Cada requisito deve representar uma característica única da solução e ser claro para orientar o desenvolvimento.


|ID    | Descrição do Requisito                                                                                            | Prioridade |
|------|-------------------------------------------------------------------------------------------------------------------|------------|
|RF-01| O sistema deve permitir o cadastro e login de usuários (funcionários).                                             |    ALTA    | 
|RF-02| O sistema deve permitir o cadastro de pacientes.                                                                   |    ALTA    |
|RF-03| O sistema deve permitir o agendamento de consultas com data e horário                                              |    ALTA    |
|RF-04| O sistema deve permitir o registro de prontuários dos pacientes.                                                   |    ALTA    |


### 2.3 REQUISITOS NÃO FUNCIONAIS

> Preencha a tabela abaixo com os requisitos não funcionais que definem **características desejadas para o sistema que irão desenvolver**, como desempenho, segurança, usabilidade, etc.  
> Lembre-se que esses requisitos são importantes para garantir a qualidade da solução.

|ID     | Descrição do Requisito                                                                              |Prioridade |
|-------|-----------------------------------------------------------------------------------------------------|-----------|
|RNF-01| O sistema deve carregar as páginas em até 3 segundos para garantir uma boa experiência ao usuário.  | MÉDIA     | 
|RNF-02| O sistema deve proteger as informações dos clientes por meio de criptografia e medidas de segurança.| ALTA      | 
|RNF-03| O sistema deve possuir interface simples e fácil de usar                                            | ALTA      |
|RNF-04| O sistema deve ser acessível via navegador (web).                                                   | MÉDIA  |


---

## 2.4 RESTRIÇÕES

> Restrições são limitações externas impostas ao projeto que devem ser rigorosamente obedecidas durante o desenvolvimento. Elas podem estar relacionadas a prazos, tecnologias obrigatórias ou proibidas, ambiente de execução, normas legais ou políticas internas da organização. Diferente dos requisitos não funcionais, que indicam características desejadas do sistema, as restrições determinam limites fixos que influenciam as decisões de projeto.

> A tabela abaixo deve ser preenchida com as restrições específicas que **impactam seu projeto**. Caso não haja alguma restrição adicional além das já listadas, mantenha a tabela conforme está.

| ID  | Restrição                                                        |
|------|-----------------------------------------------------------------|
| 01   | O projeto deverá ser entregue até o final do semestre.          |
| 02   |  |
| 03   | O sistema deverá utilizar tecnologias gratuitas ou de baixo custo.|
| 04   | O sistema deverá ser compatível com navegadores modernos (Google Chrome, Edge).|
| 05   | O sistema deverá possuir interface em português.                |
| 06   | O sistema deverá ser simples o suficiente para treinamento rápido dos funcionários.|




 
> **Links Úteis**:
> - [O que são Requisitos Funcionais e Requisitos Não Funcionais?](https://codificar.com.br/requisitos-funcionais-nao-funcionais/)
> - [O que são requisitos funcionais e requisitos não funcionais?](https://analisederequisitos.com.br/requisitos-funcionais-e-requisitos-nao-funcionais-o-que-sao/)



