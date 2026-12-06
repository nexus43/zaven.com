```javascript
"use strict";

/*
 ZAVEN AI — MOTOR DE CONHECIMENTO LOCAL
 --------------------------------------
 Esta versão não usa modelos de IA, APIs ou chaves.
 O conhecimento está organizado em exemplos, conceitos,
 palavras relacionadas, perguntas e respostas.

 IMPORTANTE:
 Adicionar exemplos não transforma este código em um
 modelo como o ChatGPT. Ele funciona como um assistente
 baseado em conhecimento e reconhecimento de perguntas.
 Para aprender assuntos novos, você pode adicionar dados
 aos bancos de conhecimento abaixo.
*/

const ZAVEN = (() => {

    // ==========================================
    // 1. CONFIGURAÇÕES
    // ==========================================

    const CONFIG = {
        nome: "ZAVEN",
        maxMensagens: 30,
        maxHistorico: 20,
        mensagemInicial:
            "Olá! Eu sou a ZAVEN. Posso ajudar com programação, tecnologia, informática e desenvolvimento de sites.",
        respostaDesconhecida:
            "Ainda não tenho conhecimento suficiente para responder isso com segurança. Você pode perguntar de outra forma ou usar outros termos?"
    };

    let quantidadeMensagens = 0;
    let historico = [];
    let processando = false;

    // ==========================================
    // 2. ELEMENTOS DO HTML
    // ==========================================

    const input = document.getElementById("userInput");
    const sendButton = document.getElementById("sendButton");
    const messages = document.getElementById("messages");
    const welcome = document.getElementById("welcome");
    const usage = document.getElementById("usage");
    const limitMessage = document.getElementById("limitMessage");
    const newChatButton = document.getElementById("newChat");
    const clearChatButton = document.getElementById("clearChat");
    const newChatFromLimit = document.getElementById("newChatFromLimit");

    // ==========================================
    // 3. NORMALIZAÇÃO DE TEXTO
    // ==========================================

    function normalizar(texto) {
        return String(texto || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^\w\s.+#/-]/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    function separarPalavras(texto) {
        return normalizar(texto)
            .split(" ")
            .filter(palavra => palavra.length > 1);
    }

    // ==========================================
    // 4. DICIONÁRIO DE ABREVIAÇÕES
    // ==========================================

    const abreviacoes = {
        "vc": "voce",
        "vcs": "voces",
        "pq": "porque",
        "q": "que",
        "oq": "o que",
        "oqe": "o que",
        "tb": "tambem",
        "tbm": "tambem",
        "nn": "nao",
        "n": "nao",
        "ss": "sim",
        "blz": "beleza",
        "vlw": "valeu",
        "obg": "obrigado",
        "pfv": "por favor",
        "pf": "por favor",
        "cm": "como",
        "td": "tudo",
        "tlg": "entendeu",
        "sla": "sei la",
        "mds": "meu deus",
        "hj": "hoje",
        "agr": "agora",
        "dps": "depois",
        "qnd": "quando",
        "qto": "quanto",
        "tb": "tambem",
        "eh": "e",
        "ehq": "e que",
        "nss": "nossa",
        "man": "pessoa",
        "mano": "pessoa",
        "site": "site",
        "js": "javascript",
        "html": "html",
        "css": "css",
        "py": "python",
        "php": "php",
        "sql": "sql",
        "bd": "banco de dados",
        "db": "banco de dados",
        "api": "api",
        "ia": "inteligencia artificial",
        "ti": "tecnologia da informacao",
        "pc": "computador",
        "cpu": "processador",
        "gpu": "placa de video",
        "ram": "memoria ram",
        "hd": "disco rigido",
        "ssd": "unidade ssd",
        "url": "endereco da internet",
        "http": "protocolo http",
        "https": "protocolo https",
        "git": "git",
        "github": "github",
        "cmd": "prompt de comando",
        "ide": "ambiente de desenvolvimento",
        "dev": "desenvolvedor",
        "front": "frontend",
        "back": "backend",
        "fullstack": "desenvolvimento frontend backend"
    };

    function expandirAbreviacoes(texto) {
        const palavras = normalizar(texto).split(" ");

        return palavras
            .map(palavra => abreviacoes[palavra] || palavra)
            .join(" ");
    }

    // ==========================================
    // 5. BANCO DE CONHECIMENTO
    // ==========================================

    const conhecimento = [

        // --------------------------------------
        // CONVERSA
        // --------------------------------------

        {
            palavras: ["oi", "ola", "eai", "opa", "bom dia", "boa tarde", "boa noite"],
            resposta: "Olá! Como posso ajudar você hoje?"
        },
        {
            palavras: ["tudo bem", "como voce esta", "como vai"],
            resposta: "Estou funcionando normalmente! E você, o que gostaria de aprender?"
        },
        {
            palavras: ["obrigado", "obrigada", "valeu", "agradeco"],
            resposta: "Por nada! Estou aqui para ajudar."
        },
        {
            palavras: ["quem e voce", "seu nome", "qual seu nome"],
            resposta: "Sou a ZAVEN, uma assistente digital criada para ajudar com tecnologia, informática e programação."
        },
        {
            palavras: ["o que voce sabe", "quais assuntos", "o que pode fazer"],
            resposta: "Posso explicar conceitos de informática, programação, HTML, CSS, JavaScript, Python, PHP, bancos de dados, redes, Git e desenvolvimento web."
        },
        {
            palavras: ["voce e uma ia", "voce e inteligencia artificial"],
            resposta: "Sou um assistente programado em JavaScript, com uma base de conhecimento e um sistema de reconhecimento de perguntas. Não sou um modelo de linguagem treinado como o ChatGPT."
        },

        // --------------------------------------
        // INFORMÁTICA
        // --------------------------------------

        {
            palavras: ["o que e informatica", "definicao informatica"],
            resposta: "Informática é a área que estuda o processamento automático de informações usando computadores e sistemas digitais."
        },
        {
            palavras: ["o que e computador", "definicao computador"],
            resposta: "Computador é um equipamento eletrônico que recebe dados, processa informações e produz resultados."
        },
        {
            palavras: ["o que e hardware", "definicao hardware"],
            resposta: "Hardware é a parte física de um computador. Exemplos: teclado, mouse, monitor, memória RAM, processador e placa-mãe."
        },
        {
            palavras: ["o que e software", "definicao software"],
            resposta: "Software é a parte lógica de um sistema: programas, aplicativos, jogos e sistemas operacionais."
        },
        {
            palavras: ["hardware e software diferenca", "diferenca hardware software"],
            resposta: "Hardware é a parte física do computador. Software são os programas que funcionam nele."
        },
        {
            palavras: ["o que e sistema operacional"],
            resposta: "Sistema operacional é o software principal que gerencia o computador, seus arquivos, programas e dispositivos. Exemplos: Windows, Linux, macOS e Android."
        },
        {
            palavras: ["o que e windows"],
            resposta: "Windows é um sistema operacional desenvolvido pela Microsoft para computadores."
        },
        {
            palavras: ["o que e linux"],
            resposta: "Linux é uma família de sistemas operacionais baseada no kernel Linux. Existem distribuições como Ubuntu, Debian e Fedora."
        },

            resposta: "A memória RAM guarda temporariamente os dados que os programas estão usando. Quando o computador é desligado, os dados armazenados nela são perdidos."
        },
        {
            palavras: ["o que e processador", "para que serve cpu"],
            resposta: "O processador, também chamado de CPU, executa instruções e realiza operações necessárias para o funcionamento do computador."
        },
        {
            palavras: ["o que e placa de video", "para que serve gpu"],
            resposta: "A GPU é responsável pelo processamento gráfico. Ela ajuda a gerar imagens, vídeos, interfaces e gráficos de jogos."
        },
        {
            palavras: ["o que e placa mae"],
            resposta: "A placa-mãe é a placa principal do computador. Ela conecta componentes como processador, memória RAM, armazenamento e outros dispositivos."
        },
        {
            palavras: ["o que e ssd"],
            resposta: "SSD é um dispositivo de armazenamento que utiliza memória flash. Ele costuma ser mais rápido que um HD tradicional."
        },
        {
            palavras: ["o que e hd"],
            resposta: "HD é um dispositivo de armazenamento que utiliza discos magnéticos para guardar arquivos, programas e o sistema operacional."
        },
        {
            palavras: ["diferenca ssd hd"],
            resposta: "O SSD usa memória flash e costuma ter maior velocidade. O HD utiliza discos magnéticos e geralmente oferece mais espaço por um custo menor."
        },
        {
            palavras: ["o que e fonte computador"],
            resposta: "A fonte de alimentação converte a energia elétrica e fornece energia aos componentes do computador."
        },
        {
            palavras: ["o que e memoria cache"],
            resposta: "Memória cache é uma memória rápida usada para guardar dados e instruções que podem ser necessários novamente pelo processador."
        },
        {
            palavras: ["o que e periférico"],
            resposta: "Periféricos são dispositivos conectados ao computador. Exemplos: teclado, mouse, impressora, webcam e microfone."
        },

        // --------------------------------------
        // INTERNET E REDES
        // --------------------------------------

        {
            palavras: ["o que e internet"],
            resposta: "Internet é uma rede mundial que conecta computadores, servidores, celulares e outros dispositivos."
        },
        {
            palavras: ["o que e rede de computadores"],
            resposta: "Uma rede de computadores permite que dispositivos se comuniquem e compartilhem informações e recursos."
        },
        {
            palavras: ["o que e ip", "endereco ip"],
            resposta: "Um endereço IP identifica uma interface de rede para permitir a comunicação entre dispositivos. Existem IPv4 e IPv6."
        },
        {
            palavras: ["o que e dns"],
            resposta: "DNS é o sistema que traduz nomes de domínio, como exemplo.com, em endereços IP usados para localizar servidores."
        },
        {
            palavras: ["o que e roteador"],
            resposta: "Roteador é um equipamento que encaminha dados entre redes. Em casa, normalmente conecta sua rede local à internet."
        },
        {
            palavras: ["o que e servidor"],
            resposta: "Servidor é um computador ou programa que fornece serviços ou recursos a outros dispositivos, chamados clientes."
        },
        {
            palavras: ["o que e cliente servidor"],
            resposta: "No modelo cliente-servidor, o cliente faz uma solicitação e o servidor processa essa solicitação e retorna uma resposta."
        },
        {
            palavras: ["o que e hospedagem", "hospedagem de site"],
            resposta: "Hospedagem é um serviço que disponibiliza arquivos e recursos de um site para que ele possa ser acessado pela internet."
        },
        {
            palavras: ["o que e dominio"],
            resposta: "Domínio é o nome usado para acessar um endereço na internet, como exemplo.com."
        },
        {
            palavras: ["o que e url"],
            resposta: "URL é o endereço de um recurso na internet. Pode indicar uma página, imagem, arquivo ou outro conteúdo."
        },
        {
            palavras: ["o que e http"],
            resposta: "HTTP é um protocolo usado para comunicação entre clientes e servidores na web."
        },
        {
            palavras: ["o que e https"],
            resposta: "HTTPS é a versão do HTTP protegida por criptografia TLS, ajudando a proteger os dados transmitidos entre navegador e servidor."
        },
        {
            palavras: ["o que e navegador"],
            resposta: "Navegador é um programa usado para acessar sites. Exemplos: Chrome, Edge, Firefox e Safari."
        },
        {
            palavras: ["o que e browser"],
            resposta: "Browser é outra palavra para navegador de internet."
        },
        {
            palavras: ["o que e wifi"],
            resposta: "Wi-Fi é uma tecnologia que permite conectar dispositivos a uma rede sem usar cabos."
        },
        {
            palavras: ["o que e banda larga"],
            resposta: "Banda larga é uma conexão de internet com capacidade para transmitir dados em velocidades maiores que conexões antigas de baixa velocidade."
        },

        // --------------------------------------
        // HTML
        // --------------------------------------

        {
            palavras: ["o que e html"],
            resposta: "HTML é uma linguagem de marcação usada para estruturar o conteúdo de páginas web. Ela define títulos, parágrafos, imagens, links, formulários e outras partes da página."
        },
        {
            palavras: ["para que serve html"],
            resposta: "HTML serve para organizar o conteúdo de uma página. Ele define elementos como títulos, textos, imagens, links, listas e formulários."
        },
        {
            palavras: ["html e linguagem de programacao"],
            resposta: "HTML é uma linguagem de marcação, não uma linguagem de programação. Ela organiza o conteúdo de páginas web."
        },
        {
            palavras: ["o que e tag html"],
            resposta: "Uma tag HTML define um elemento da página. Exemplo: <p> cria um parágrafo e <h1> cria um título principal."
        },
        {
            palavras: ["para que serve div"],
            resposta: "A tag div cria um contêiner genérico usado para agrupar outros elementos HTML."
        },
        {
            palavras: ["para que serve p html"],
            resposta: "A tag p representa um parágrafo de texto."
        },
        {
            palavras: ["para que serve h1"],
            resposta: "A tag h1 representa o título principal de uma seção ou página."
        },
        {
            palavras: ["para que serve a html", "tag a"],
            resposta: "A tag a cria um link. Exemplo: <a href='https://example.com'>Abrir site</a>."
        },
        {
            palavras: ["para que serve img"],
            resposta: "A tag img exibe uma imagem. O atributo src informa o caminho da imagem e alt fornece uma descrição alternativa."
        },
        {
            palavras: ["para que serve input"],
            resposta: "A tag input cria um campo de entrada de dados, como texto, senha, email ou número."
        },
        {
            palavras: ["para que serve button html"],
            resposta: "A tag button cria um botão que pode executar ações, enviar formulários ou interagir com JavaScript."
        },
        {
            palavras: ["para que serve form"],
            resposta: "A tag form agrupa campos para coletar e enviar informações de um usuário."
        },
        {
            palavras: ["o que e atributo html"],
            resposta: "Atributos fornecem informações ou configurações para elementos HTML. Exemplos: id, class, href, src, alt e type."
        },
        {
            palavras: ["o que e id html"],
            resposta: "O atributo id identifica um elemento de forma única dentro de uma página."
        },
        {
            palavras: ["o que e class html"],
            resposta: "O atributo class permite identificar um ou mais elementos para aplicar estilos CSS ou selecioná-los com JavaScript."
        },
        {
            palavras: ["o que e semantica html"],
            resposta: "HTML semântico usa elementos que descrevem o significado do conteúdo, como header, nav, main, article, section e footer."
        },

        // --------------------------------------
        // CSS
        // --------------------------------------

        {
            palavras: ["o que e css"],
            resposta: "CSS é a linguagem usada para definir a aparência de páginas web: cores, tamanhos, espaçamentos, fontes, posicionamento e layouts."
        },
        {
            palavras: ["para que serve css"],
            resposta: "CSS serve para estilizar páginas HTML, controlando cores, fontes, dimensões, bordas, alinhamento e responsividade."
        },
        {
            palavras: ["o que e seletor css"],
            resposta: "Um seletor CSS identifica quais elementos HTML receberão determinados estilos. Exemplos: p, .classe e #identificador."
        },
        {
            palavras: ["o que e margin"],
            resposta: "margin define o espaço externo ao redor de um elemento."
        },
        {
            palavras: ["o que e padding"],
            resposta: "padding define o espaço interno entre o conteúdo de um elemento e sua borda."
        },
        {
            palavras: ["diferenca margin padding"],
            resposta: "margin cria espaço fora do elemento. padding cria espaço dentro do elemento, entre o conteúdo e a borda."
        },
        {
            palavras: ["o que e flexbox"],
            resposta: "Flexbox é um sistema de layout CSS que facilita organizar elementos em linhas ou colunas e controlar alinhamento e distribuição de espaço."
        },
        {
            palavras: ["o que e grid css"],
            resposta: "CSS Grid é um sistema de layout que organiza elementos em linhas e colunas."
        },
        {
            palavras: ["o que e responsividade"],
            resposta: "Responsividade é a capacidade de uma página se adaptar a diferentes tamanhos de tela, como celulares, tablets e computadores."
        },
        {
            palavras: ["o que e media query"],
            resposta: "Media queries permitem aplicar estilos CSS dependendo de características do dispositivo, como largura da tela."
        },
        {
            palavras: ["o que e hover"],
            resposta: ":hover é uma pseudoclasse CSS aplicada quando o ponteiro está sobre um elemento."
        },
        {
            palavras: ["o que e position css"],
            resposta: "A propriedade position controla como um elemento é posicionado. Valores comuns incluem static, relative, absolute, fixed e sticky."
        },

                    palavras: ["o que e z index"],
            resposta: "z-index controla a ordem de sobreposição de elementos posicionados em CSS."
        },

        // --------------------------------------
        // JAVASCRIPT
        // --------------------------------------

        {
            palavras: ["o que e javascript", "definicao javascript"],
            resposta: "JavaScript é uma linguagem de programação muito usada para criar interatividade em sites, aplicações web, servidores e outras ferramentas."
        },
        {
            palavras: ["para que serve javascript"],
            resposta: "JavaScript pode validar formulários, responder a cliques, alterar páginas, consultar APIs, criar aplicações e executar lógica no navegador ou servidor."
        },
        {
            palavras: ["javascript e java"],
            resposta: "JavaScript e Java são linguagens diferentes. Apesar dos nomes parecidos, possuem sintaxe, ecossistemas e usos distintos."
        },
        {
            palavras: ["o que e variavel javascript"],
            resposta: "Variável guarda um valor para ser usado posteriormente. Em JavaScript, podemos declarar variáveis com let, const e var."
        },
        {
            palavras: ["o que e let javascript"],
            resposta: "let declara uma variável cujo valor pode ser alterado. Exemplo: let idade = 15;"
        },
        {
            palavras: ["o que e const javascript"],
            resposta: "const declara uma variável que não pode receber uma nova atribuição. Exemplo: const nome = 'Ana';"
        },
        {
            palavras: ["o que e var javascript"],
            resposta: "var é uma forma antiga de declarar variáveis em JavaScript. Em códigos modernos, geralmente é preferível usar let ou const."
        },
        {
            palavras: ["o que e function javascript"],
            resposta: "function declara uma função, que é um bloco de código reutilizável. Exemplo: function saudacao() { return 'Olá'; }"
        },
        {
            palavras: ["o que e return javascript"],
            resposta: "return encerra a execução de uma função e pode devolver um valor para o código que chamou essa função."
        },
        {
            palavras: ["o que e parametro javascript"],
            resposta: "Parâmetro é uma variável definida na declaração de uma função para receber um valor. Exemplo: function somar(a, b) { return a + b; }"
        },
        {
            palavras: ["o que e argumento javascript"],
            resposta: "Argumento é o valor enviado para um parâmetro quando uma função é chamada. Exemplo: somar(2, 3), onde 2 e 3 são argumentos."
        },
        {
            palavras: ["o que e array javascript"],
            resposta: "Array é uma estrutura que armazena vários valores em uma única variável. Exemplo: const frutas = ['maçã', 'uva', 'banana'];"
        },
        {
            palavras: ["o que e objeto javascript"],
            resposta: "Objeto organiza informações em propriedades e valores. Exemplo: const pessoa = { nome: 'Ana', idade: 20 };"
        },
        {
            palavras: ["o que e if javascript"],
            resposta: "if executa um bloco de código quando uma condição é verdadeira. Exemplo: if (idade >= 18) { console.log('Maior de idade'); }"
        },
        {
            palavras: ["o que e else javascript"],
            resposta: "else define o bloco que será executado quando a condição do if não for verdadeira."
        },
        {
            palavras: ["o que e for javascript"],
            resposta: "for cria um laço de repetição. Ele permite executar um bloco de código várias vezes."
        },
        {
            palavras: ["o que e while javascript"],
            resposta: "while repete um bloco enquanto uma condição for verdadeira."
        },
        {
            palavras: ["o que e onclick"],
            resposta: "onclick é um atributo HTML que executa JavaScript quando um elemento recebe um clique. Em projetos modernos, addEventListener costuma ser uma opção melhor."
        },
        {
            palavras: ["o que e addeventlistener"],
            resposta: "addEventListener registra uma função para responder a eventos. Exemplo: botao.addEventListener('click', () => { alert('Clicou!'); });"
        },
        {
            palavras: ["o que e dom javascript"],
            resposta: "DOM é a representação da página HTML como uma estrutura de objetos que JavaScript pode consultar e modificar."
        },
        {
            palavras: ["o que e getelementbyid"],
            resposta: "document.getElementById('nome') procura um elemento HTML pelo seu atributo id."
        },
        {
            palavras: ["o que e queryselector"],
            resposta: "document.querySelector() seleciona o primeiro elemento que corresponde a um seletor CSS."
        },
        {
            palavras: ["o que e textcontent"],
            resposta: "textContent permite consultar ou alterar o texto de um elemento HTML."
        },
        {
            palavras: ["o que e innerhtml"],
            resposta: "innerHTML permite consultar ou alterar o conteúdo HTML de um elemento. Evite inserir conteúdo não confiável com essa propriedade."
        },
        {
            palavras: ["o que e json"],
            resposta: "JSON é um formato de texto usado para representar e trocar dados estruturados entre aplicações."
        },
        {
            palavras: ["o que e promise javascript"],
            resposta: "Promise representa o resultado futuro de uma operação assíncrona. Ela pode estar pendente, resolvida ou rejeitada."
        },
        {
            palavras: ["o que e async await"],
            resposta: "async e await facilitam trabalhar com operações assíncronas em JavaScript. await aguarda a resolução de uma Promise dentro de uma função async."
        },
        {
            palavras: ["o que e fetch javascript"],
            resposta: "fetch() realiza requisições HTTP. É muito usado para buscar dados de APIs."
        },

        // --------------------------------------
        // PYTHON
        // --------------------------------------

        {
            palavras: ["o que e python"],
            resposta: "Python é uma linguagem de programação conhecida por sua sintaxe simples. É utilizada em automação, desenvolvimento web, ciência de dados, inteligência artificial e outras áreas."
        },
        {
            palavras: ["para que serve python"],
            resposta: "Python pode automatizar tarefas, criar aplicações, trabalhar com dados, desenvolver servidores, testar sistemas e criar ferramentas."
        },
        {
            palavras: ["o que e print python"],
            resposta: "print() mostra informações na saída do programa. Exemplo: print('Olá, mundo!')"
        },
        {
            palavras: ["o que e input python"],
            resposta: "input() recebe um texto digitado pelo usuário. Exemplo: nome = input('Seu nome: ')"
        },
        {
            palavras: ["o que e def python"],
            resposta: "def cria uma função em Python. Exemplo: def saudacao(): print('Olá!')"
        },
        {
            palavras: ["o que e return python"],
            resposta: "return devolve um resultado de uma função. Exemplo: def somar(a, b): return a + b"
        },
        {
            palavras: ["o que e lista python"],
            resposta: "Lista é uma estrutura que guarda vários valores em uma sequência. Exemplo: frutas = ['maçã', 'uva', 'banana']"
        },
        {
            palavras: ["o que e dicionario python"],
            resposta: "Dicionário guarda informações em pares de chave e valor. Exemplo: pessoa = {'nome': 'Ana', 'idade': 20}"
        },
        {
            palavras: ["o que e tupla python"],
            resposta: "Tupla é uma sequência de valores que, diferentemente de uma lista, não pode ser alterada diretamente após sua criação."
        },
        {
            palavras: ["o que e set python"],
            resposta: "set é uma coleção que armazena valores únicos, sem manter uma ordem de índice."
        },
        {
            palavras: ["o que e import python"],
            resposta: "import carrega um módulo para que você possa utilizar suas funções e recursos. Exemplo: import datetime"
        },
        {
            palavras: ["o que e datetime python"],
            resposta: "datetime é um módulo da biblioteca padrão do Python usado para trabalhar com datas, horários e intervalos de tempo."
        },
        {
            palavras: ["o que e pip python"],
            resposta: "pip é uma ferramenta usada para instalar e gerenciar pacotes Python."
        },
        {
            palavras: ["o que e elif python"],
            resposta: "elif significa 'else if'. Ele permite verificar outra condição quando as condições anteriores não foram satisfeitas."
        },
        {
            palavras: ["o que e try except python"],
            resposta: "try e except permitem tratar exceções. O código dentro de try é executado e except pode tratar um erro específico."
        },
        {
            palavras: ["o que e classe python"],
            resposta: "class define uma classe, que funciona como um modelo para criar objetos com dados e comportamentos."
        },
        {
            palavras: ["o que e biblioteca python"],
            resposta: "Biblioteca é um conjunto de códigos reutilizáveis que oferece funções e ferramentas para realizar tarefas específicas."
        },

        // --------------------------------------
        // PHP
        // --------------------------------------

        {
            palavras: ["o que e php"],
            resposta: "PHP é uma linguagem de programação muito usada no desenvolvimento web, principalmente para executar código no servidor."
        },
        {
            palavras: ["para que serve php"],
            resposta: "PHP pode processar formulários, gerenciar sessões, conectar aplicações a bancos de dados e gerar conteúdo dinâmico para páginas."
        },
        {
            palavras: ["o que e echo php"],
            resposta: "echo exibe uma ou mais strings na saída do PHP. Exemplo: echo 'Olá!';"
        },
        {
            palavras: ["o que e variavel php"],
            resposta: "Variáveis PHP começam com o símbolo $. Exemplo: $nome = 'Ana';"
        },
        {
            palavras: ["o que e array php"],
            resposta: "Array em PHP armazena vários valores em uma única variável. Pode usar índices numéricos ou chaves nomeadas."
        },
        {
            palavras: ["o que e foreach php"],
            resposta: "foreach percorre os elementos de um array ou objeto iterável."
        },
        {
            palavras: ["o que e laravel"],
            resposta: "Laravel é um framework PHP que oferece ferramentas para criar aplicações web, organizar rotas, acessar bancos de dados e estruturar projetos."
        },

        // --------------------------------------
        // BACK-END E FRONT-END
        // --------------------------------------

        {
            palavras: ["o que e frontend"],
            resposta: "Frontend é a parte de uma aplicação com a qual o usuário interage. Na web, costuma envolver HTML, CSS e JavaScript."
        },
        {
            palavras: ["o que e backend"],
            resposta: "Backend é a parte que executa a lógica no servidor, processa solicitações, aplica regras e pode acessar bancos de dados."
        },
        {
            palavras: ["o que e fullstack"],
            resposta: "Desenvolvimento full stack envolve trabalhar tanto no frontend quanto no backend de uma aplicação."
        },
        {
            palavras: ["frontend e backend diferenca"],
            resposta: "Frontend é a interface que o usuário vê e utiliza. Backend processa dados e regras nos bastidores, geralmente no servidor."
        },
        {
            palavras: ["o que e framework"],
            resposta: "Framework é uma estrutura com ferramentas e convenções que ajudam a desenvolver aplicações de maneira organizada."

                        resposta: "Algoritmo de busca é um método usado para localizar um elemento dentro de uma coleção de dados."
        },
        {
            palavras: ["o que e algoritmo de ordenacao"],
            resposta: "Algoritmo de ordenação organiza elementos seguindo uma regra, como ordem alfabética ou numérica."
        },
        {
            palavras: ["o que e recursividade"],
            resposta: "Recursividade acontece quando uma função chama a si mesma para resolver partes menores de um problema."
        },
        {
            palavras: ["o que e orientacao a objetos"],
            resposta: "Programação orientada a objetos organiza o código usando classes e objetos que podem conter dados e comportamentos."
        },
        {
            palavras: ["o que e heranca programacao"],
            resposta: "Herança permite que uma classe aproveite características e comportamentos definidos por outra classe."
        },
        {
            palavras: ["o que e encapsulamento"],
            resposta: "Encapsulamento organiza e protege os detalhes internos de um objeto, expondo apenas operações apropriadas."
        },
        {
            palavras: ["o que e polimorfismo"],
            resposta: "Polimorfismo permite que diferentes objetos sejam utilizados por uma interface comum, apresentando comportamentos específicos."
        },

        // --------------------------------------
        // MATEMÁTICA E LÓGICA
        // --------------------------------------

        {
            palavras: ["o que e soma"],
            resposta: "Soma é uma operação matemática que adiciona valores. Exemplo: 2 + 3 = 5."
        },
        {
            palavras: ["o que e subtracao"],
            resposta: "Subtração é uma operação matemática que calcula a diferença entre valores. Exemplo: 8 - 3 = 5."
        },
        {
            palavras: ["o que e multiplicacao"],
            resposta: "Multiplicação é uma operação que representa uma soma repetida. Exemplo: 4 × 3 = 12."
        },
        {
            palavras: ["o que e divisao"],
            resposta: "Divisão é uma operação que distribui uma quantidade em partes. Exemplo: 12 ÷ 3 = 4."
        },
        {
            palavras: ["o que e porcentagem"],
            resposta: "Porcentagem representa uma parte de cem. Por exemplo, 25% corresponde a 25 partes de cada 100."
        },
        {
            palavras: ["o que e logica booleana"],
            resposta: "Lógica booleana trabalha com valores verdadeiro e falso e operações como AND, OR e NOT."
        },

        // --------------------------------------
        // TECNOLOGIA E CARREIRA
        // --------------------------------------

        {
            palavras: ["o que e desenvolvedor"],
            resposta: "Desenvolvedor é o profissional que cria, testa, mantém e melhora programas, sites, sistemas ou aplicativos."
        },
        {
            palavras: ["o que e programador"],
            resposta: "Programador é alguém que escreve código para criar programas e resolver problemas usando computadores."
        },
        {
            palavras: ["o que e analista de ti"],
            resposta: "Analista de TI trabalha com sistemas, tecnologia e processos para ajudar uma organização a resolver necessidades técnicas."
        },
        {
            palavras: ["o que e suporte tecnico"],
            resposta: "Suporte técnico ajuda a identificar e resolver problemas relacionados a computadores, programas, redes e outros recursos tecnológicos."
        },
        {
            palavras: ["o que e portfolio"],
            resposta: "Portfólio é uma coleção de projetos e trabalhos que demonstra habilidades e experiências."
        },
        {
            palavras: ["o que e certificado"],
            resposta: "Certificado é um documento que comprova a conclusão de um curso, treinamento ou atividade, conforme os critérios de quem o emitiu."
        },
        {
            palavras: ["o que e tecnologia da informacao"],
            resposta: "Tecnologia da Informação, ou TI, envolve o uso de computadores, sistemas, redes e dados para armazenar, processar e transmitir informações."
        },
        {
            palavras: ["o que e computacao em nuvem"],
            resposta: "Computação em nuvem permite utilizar recursos de processamento, armazenamento e serviços pela internet."
        },
        {
            palavras: ["o que e inteligencia artificial"],
            resposta: "Inteligência artificial é uma área da computação que desenvolve sistemas capazes de realizar tarefas que normalmente exigem habilidades como reconhecimento de padrões, previsão e compreensão de linguagem."
        },
        {
            palavras: ["o que e machine learning"],
            resposta: "Machine learning é uma área da inteligência artificial em que sistemas aprendem padrões a partir de dados."
        },
        {
            palavras: ["o que e modelo de linguagem"],
            resposta: "Modelo de linguagem é um sistema treinado para reconhecer padrões em textos e produzir ou interpretar linguagem."
        },
        {
            palavras: ["o que e treinamento de ia"],
            resposta: "Treinamento de IA é o processo de ajustar um modelo usando dados e métodos computacionais para que ele aprenda padrões."
        },

        // --------------------------------------
        // FERRAMENTAS
        // --------------------------------------

        {
            palavras: ["o que e monaco editor"],
            resposta: "Monaco Editor é o editor de código utilizado no Visual Studio Code e disponibilizado para uso em aplicações web."
        },
        {
            palavras: ["o que e console javascript"],
            resposta: "O console é uma ferramenta usada para exibir mensagens, investigar valores e ajudar a encontrar erros durante o desenvolvimento."
        },
        {
            palavras: ["o que e localstorage"],
            resposta: "localStorage permite guardar dados no navegador para que continuem disponíveis após recarregar a página."
        },
        {
            palavras: ["o que e sessionstorage"],
            resposta: "sessionStorage armazena dados no navegador durante a sessão da aba atual."
        },
        {
            palavras: ["o que e npm"],
            resposta: "npm é um gerenciador de pacotes muito utilizado no ecossistema Node.js."
        },
        {
            palavras: ["o que e terminal"],
            resposta: "Terminal é uma interface de texto usada para executar comandos e interagir com o sistema operacional."
        },
        {
            palavras: ["o que e cmd"],
            resposta: "CMD é o interpretador de comandos tradicional do Windows, usado para executar comandos e scripts."
        },
        {
            palavras: ["o que e powershell"],
            resposta: "PowerShell é um ambiente de linha de comando e automação desenvolvido pela Microsoft."
        },
        {
            palavras: ["o que e vscode"],
            resposta: "Visual Studio Code é um editor de código gratuito que pode ser ampliado com extensões."
        },

        // --------------------------------------
        // SISTEMAS E ARQUIVOS
        // --------------------------------------

        {
            palavras: ["o que e arquivo"],
            resposta: "Arquivo é uma unidade de armazenamento de informações, como um documento, imagem, vídeo ou programa."
        },
        {
            palavras: ["o que e extensao de arquivo"],
            resposta: "A extensão indica o tipo ou formato de um arquivo. Exemplos: .html, .css, .js, .py, .php e .txt."
        },
        {
            palavras: ["o que e pasta"],
            resposta: "Pasta é uma estrutura usada para organizar arquivos e outras pastas."
        },
        {
            palavras: ["o que e caminho de arquivo"],
            resposta: "Caminho de arquivo é o endereço que indica onde um arquivo ou pasta está localizado no sistema."
        },
        {
            palavras: ["o que e sistema de arquivos"],
            resposta: "Sistema de arquivos é a estrutura usada por um sistema operacional para organizar e localizar dados em dispositivos de armazenamento."
        },

        // --------------------------------------
        // CONCEITOS DE PRODUTIVIDADE
        // --------------------------------------

        {
            palavras: ["o que e documentacao"],
            resposta: "Documentação é o conjunto de informações que explica como um programa, sistema ou projeto funciona e como utilizá-lo."
        },
        {
            palavras: ["o que e teste de software"],
            resposta: "Teste de software verifica se uma aplicação funciona como esperado e ajuda a identificar problemas."
        },
        {
            palavras: ["o que e teste unitario"],
            resposta: "Teste unitário verifica uma pequena parte isolada do código, como uma função."
        },
        {
            palavras: ["o que e manutencao de software"],
            resposta: "Manutenção de software envolve corrigir erros, atualizar recursos e melhorar sistemas existentes."
        },
        {
            palavras: ["o que e versao de software"],
            resposta: "Versão identifica uma edição específica de um software e ajuda a acompanhar suas alterações."
        },

        // --------------------------------------
        // FIM DA BASE DE CONHECIMENTO
        // --------------------------------------
    ];

    // ==========================================
    // 6. BANCO DE EXEMPLOS DE PERGUNTAS
    // ==========================================

    const exemplosPerguntas = [
        {
            pergunta: "o que é html",
            resposta: "HTML é uma linguagem de marcação usada para estruturar páginas web."
        },
        {
            pergunta: "para que serve css",
            resposta: "CSS controla a aparência e o layout das páginas web."
        },
        {
            pergunta: "como funciona javascript",
            resposta: "JavaScript executa instruções e permite criar interatividade em páginas e aplicações."
        },
        {
            pergunta: "como criar um site",
            resposta: "Você pode começar criando um arquivo index.html, adicionar a estrutura da página e depois usar CSS para estilizar e JavaScript para adicionar interatividade."
        },
        {
            pergunta: "como aprender programação",
            resposta: "Comece com uma linguagem, aprenda os fundamentos e pratique criando pequenos projetos. Evolua gradualmente."
        },
        {
            pergunta: "como criar uma funcao",
            resposta: "Uma função agrupa instruções reutilizáveis. Em JavaScript: function saudacao() { return 'Olá!'; }"
        },
        {
            pergunta: "como criar uma variavel",
            resposta: "Em JavaScript, use let ou const. Exemplo: const nome = 'Ana';"
        },
        {
            pergunta: "como criar um botao",
            resposta: "Em HTML: <button id='meuBotao'>Clique</button>. Você pode adicionar um evento com JavaScript."
        },
        {
            pergunta: "como validar um formulario",
            resposta: "Você pode verificar os valores dos campos com JavaScript e também usar os atributos de validação do HTML, como required e type='email'."
        },
        {
            pergunta: "como salvar dados",
            resposta: "Para dados simples no navegador, você pode utilizar localStorage. Para aplicações com vários usuários, normalmente é necessário um backend e um banco de dados."
        }
    ];

        // ==========================================
    // 7. ÍNDICE DE CONHECIMENTO
    // ==========================================

    const indiceConhecimento = new Map();

    function criarIndice() {
        conhecimento.forEach((item, index) => {
            item.palavras.forEach(palavra => {
                const chave = normalizar(palavra);

                if (!indiceConhecimento.has(chave)) {
                    indiceConhecimento.set(chave, []);
                }

                indiceConhecimento.get(chave).push(index);
            });
        });
    }

    criarIndice();

    // ==========================================
    // 8. SISTEMA DE PONTUAÇÃO
    // ==========================================

    function calcularPontuacao(pergunta, palavrasChave) {
        const texto = normalizar(pergunta);
        const palavras = separarPalavras(texto);

        let pontos = 0;

        palavrasChave.forEach(chave => {
            const termo = normalizar(chave);

            if (texto === termo) {
                pontos += 15;
            } else if (texto.includes(termo)) {
                pontos += 8;
            }

            const partes = separarPalavras(termo);

            partes.forEach(parte => {
                if (palavras.includes(parte)) {
                    pontos += 3;
                }
            });
        });

        return pontos;
    }

    // ==========================================
    // 9. BUSCA NA BASE DE CONHECIMENTO
    // ==========================================

    function buscarConhecimento(pergunta) {
        const perguntaNormalizada = expandirAbreviacoes(pergunta);

        let melhorResultado = null;
        let maiorPontuacao = 0;

        conhecimento.forEach(item => {
            const pontuacao = calcularPontuacao(
                perguntaNormalizada,
                item.palavras
            );

            if (pontuacao > maiorPontuacao) {
                maiorPontuacao = pontuacao;
                melhorResultado = item;
            }
        });

        if (maiorPontuacao < 4) {
            return null;
        }

        return {
            resposta: melhorResultado.resposta,
            pontuacao: maiorPontuacao,
            origem: "conhecimento"
        };
    }

    // ==========================================
    // 10. BUSCA NOS EXEMPLOS
    // ==========================================

    function buscarExemplo(pergunta) {
        const perguntaNormalizada = expandirAbreviacoes(pergunta);

        let melhorResultado = null;
        let maiorPontuacao = 0;

        exemplosPerguntas.forEach(item => {
            const pontuacao = calcularPontuacao(
                perguntaNormalizada,
                [item.pergunta]
            );

            if (pontuacao > maiorPontuacao) {
                maiorPontuacao = pontuacao;
                melhorResultado = item;
            }
        });

        if (!melhorResultado || maiorPontuacao < 5) {
            return null;
        }

        return {
            resposta: melhorResultado.resposta,
            pontuacao: maiorPontuacao,
            origem: "exemplo"
        };
    }

    // ==========================================
    // 11. GERADOR DE VARIAÇÕES DE PERGUNTAS
    // ==========================================

    const variacoesPergunta = [
        "o que e",
        "oq e",
        "me explica",
        "explique",
        "qual e",
        "para que serve",
        "pra que serve",
        "como funciona",
        "como usar",
        "defina",
        "fale sobre",
        "quero saber sobre",
        "pode explicar",
        "me ensina",
        "me fale sobre"
    ];

    function gerarVariacoes(assunto) {
        const resultado = [];

        variacoesPergunta.forEach(inicio => {
            resultado.push(`${inicio} ${assunto}`);
        });

        return resultado;
    }

    // ==========================================
    // 12. IDENTIFICAÇÃO DE SAUDAÇÕES
    // ==========================================

    function identificarSaudacao(pergunta) {
        const texto = normalizar(pergunta);

        const saudacoes = [
            "oi",
            "ola",
            "eai",
            "opa",
            "bom dia",
            "boa tarde",
            "boa noite"
        ];

        return saudacoes.some(saudacao => {
            return texto === saudacao ||
                texto.startsWith(saudacao + " ");
        });
    }

    // ==========================================
    // 13. IDENTIFICAÇÃO DE AGRADECIMENTOS
    // ==========================================

    function identificarAgradecimento(pergunta) {
        const texto = normalizar(pergunta);

        const agradecimentos = [
            "obrigado",
            "obrigada",
            "valeu",
            "agradeco",
            "muito obrigado"
        ];

        return agradecimentos.some(termo => {
            return texto.includes(termo);
        });
    }

    // ==========================================
    // 14. PROCESSADOR PRINCIPAL
    // ==========================================

    function processarPergunta(pergunta) {
        if (!pergunta || !String(pergunta).trim()) {
            return "Digite uma pergunta para começar.";
        }

        const texto = normalizar(pergunta);

        if (identificarSaudacao(texto)) {
            return "Olá! O que você gostaria de saber hoje?";
        }

        if (identificarAgradecimento(texto)) {
            return "Por nada! Pode perguntar quando quiser.";
        }

        const resultadoConhecimento =
            buscarConhecimento(texto);

        const resultadoExemplo =
            buscarExemplo(texto);

        if (
            resultadoConhecimento &&
            resultadoExemplo
        ) {
            return resultadoConhecimento.pontuacao >=
                resultadoExemplo.pontuacao
                ? resultadoConhecimento.resposta
                : resultadoExemplo.resposta;
        }

        if (resultadoConhecimento) {
            return resultadoConhecimento.resposta;
        }

        if (resultadoExemplo) {
            return resultadoExemplo.resposta;
        }

        return CONFIG.respostaDesconhecida;
    }

        // ==========================================
    // 15. CRIAÇÃO DE MENSAGENS
    // ==========================================

    function criarMensagem(texto, tipo) {
        const mensagem = document.createElement("div");

        mensagem.className = tipo === "user"
            ? "message user-message"
            : "message ai-message";

        const conteudo = document.createElement("div");
        conteudo.className = "message-content";

        // textContent evita interpretar texto digitado
        // pelo usuário como código HTML.
        conteudo.textContent = texto;

        mensagem.appendChild(conteudo);

        return mensagem;
    }

    // ==========================================
    // 16. EXIBIR MENSAGEM NO CHAT
    // ==========================================

    function exibirMensagem(texto, tipo) {
        if (!messages) return;

        const mensagem = criarMensagem(texto, tipo);

        messages.appendChild(mensagem);

        messages.scrollTop = messages.scrollHeight;

        return mensagem;
    }

    // ==========================================
    // 17. SALVAR HISTÓRICO
    // ==========================================

    function salvarHistorico(pergunta, resposta) {
        historico.push({
            pergunta: pergunta,
            resposta: resposta,
            horario: new Date().toISOString()
        });

        if (historico.length > CONFIG.maxHistorico) {
            historico.shift();
        }
    }

    // ==========================================
    // 18. ATUALIZAR CONTADOR DE MENSAGENS
    // ==========================================

    function atualizarContador() {
        if (!usage) return;

        usage.textContent =
            `${quantidadeMensagens}/${CONFIG.maxMensagens}`;
    }

    // ==========================================
    // 19. CONTROLAR LIMITE DE MENSAGENS
    // ==========================================

    function verificarLimite() {
        if (quantidadeMensagens >= CONFIG.maxMensagens) {
            if (limitMessage) {
                limitMessage.style.display = "block";
            }

            if (sendButton) {
                sendButton.disabled = true;
            }

            return false;
        }

        if (limitMessage) {
            limitMessage.style.display = "none";
        }

        return true;
    }

    // ==========================================
    // 20. MOSTRAR INDICADOR DE RESPOSTA
    // ==========================================

    function mostrarDigitando() {
        if (!messages) return null;

        const indicador = document.createElement("div");

        indicador.className = "message ai-message typing";
        indicador.textContent = "ZAVEN está respondendo...";

        messages.appendChild(indicador);

        messages.scrollTop = messages.scrollHeight;

        return indicador;
    }

    // ==========================================
    // 21. ENVIAR PERGUNTA
    // ==========================================

    function enviarMensagem() {
        if (processando) return;

        if (!input) return;

        const pergunta = input.value.trim();

        if (!pergunta) return;

        if (!verificarLimite()) return;

        processando = true;

        if (welcome) {
            welcome.style.display = "none";
        }

        exibirMensagem(pergunta, "user");

        input.value = "";

        const indicador = mostrarDigitando();

        quantidadeMensagens++;

        atualizarContador();

        const resposta = processarPergunta(pergunta);

        salvarHistorico(pergunta, resposta);

        if (sendButton) {
            sendButton.disabled = true;
        }

        // Pequeno atraso visual para indicar processamento.
        // A resposta continua sendo gerada localmente.
        setTimeout(() => {
            if (indicador) {
                indicador.remove();
            }

            exibirMensagem(resposta, "ai");

            processando = false;

            if (sendButton && verificarLimite()) {
                sendButton.disabled = false;
            }

            if (input) {
                input.focus();
            }
        }, 350);
    }

    // ==========================================
    // 22. INICIAR NOVA CONVERSA
    // ==========================================

    function novaConversa() {
        historico = [];
        quantidadeMensagens = 0;
        processando = false;

        if (messages) {
            messages.innerHTML = "";
        }

        if (welcome) {
            welcome.style.display = "block";
        }

        if (input) {
            input.value = "";
            input.focus();
        }

        if (limitMessage) {
            limitMessage.style.display = "none";
        }

        if (sendButton) {
            sendButton.disabled = false;
        }

        atualizarContador();
    }

    // ==========================================
    // 23. LIMPAR CONVERSA
    // ==========================================

    function limparConversa() {
        novaConversa();
    }

    // ==========================================
    // 24. EVENTOS DOS BOTÕES
    // ==========================================

    if (sendButton) {
        sendButton.addEventListener("click", enviarMensagem);
    }

    if (input) {
        input.addEventListener("keydown", evento => {
            if (
                evento.key === "Enter" &&
                !evento.shiftKey
            ) {
                evento.preventDefault();
                enviarMensagem();
            }
        });
    }

    if (newChatButton) {
        newChatButton.addEventListener(
            "click",
            novaConversa
        );
    }

    if (clearChatButton) {
        clearChatButton.addEventListener(
            "click",
            limparConversa
        );
    }

    if (newChatFromLimit) {
        newChatFromLimit.addEventListener(
            "click",
            novaConversa
        );
    }

    // ==========================================
    // 25. INICIALIZAÇÃO
    // ==========================================

    atualizarContador();

    if (welcome) {
        welcome.style.display = "block";
    }

    // ==========================================
    // 26. INFORMAÇÕES DO MOTOR
    // ==========================================

    function obterEstatisticas() {
        return {
            nome: CONFIG.nome,
            conceitos: conhecimento.length,
            exemplos: exemplosPerguntas.length,
            variacoesDePergunta: conhecimento.reduce(
                (total, item) => {
                    return total +
                        gerarVariacoes(item.palavras[0]).length;
                },
                0
            ),
            mensagensEnviadas: quantidadeMensagens,
            mensagensDisponiveis:
                CONFIG.maxMensagens - quantidadeMensagens
        };
    }

    // ==========================================
    // 27. ADICIONAR NOVO CONHECIMENTO
    // ==========================================

    function adicionarConhecimento(pergunta, resposta) {
        if (!pergunta || !resposta) {
            return {
                sucesso: false,
                mensagem: "Informe uma pergunta e uma resposta."
            };
        }

        const novaPergunta = normalizar(pergunta);
        const novaResposta = String(resposta).trim();

        if (!novaPergunta || !novaResposta) {
            return {
                sucesso: false,
                mensagem: "Os campos não podem estar vazios."
            };
        }

        const existente = conhecimento.find(item =>
            item.palavras.some(palavra =>
                normalizar(palavra) === novaPergunta
            )
        );

        if (existente) {
            return {
                sucesso: false,
                mensagem: "Esse conhecimento já existe."
            };
        }

        conhecimento.push({
            palavras: [novaPergunta],
            resposta: novaResposta
        });

        const indice = conhecimento.length - 1;

        if (!indiceConhecimento.has(novaPergunta)) {
            indiceConhecimento.set(novaPergunta, []);
        }

        indiceConhecimento.get(novaPergunta).push(indice);

        return {
            sucesso: true,
            mensagem: "Novo conhecimento adicionado."
        };
    }

    // ==========================================
    // 28. CONSULTAR HISTÓRICO
    // ==========================================

    function obterHistorico() {
        return historico.map(item => ({
            pergunta: item.pergunta,
            resposta: item.resposta,
            horario: item.horario
        }));
    }

    // ==========================================
    // 29. EXPORTAR HISTÓRICO
    // ==========================================

    function exportarHistorico() {
        const conteudo = JSON.stringify(
            historico,
            null,
            2
        );

        const arquivo = new Blob(
            [conteudo],
            { type: "application/json" }
        );

        const url = URL.createObjectURL(arquivo);

        const link = document.createElement("a");

        link.href = url;
        link.download = "zaven-historico.json";

        document.body.appendChild(link);

        link.click();

        link.remove();

        URL.revokeObjectURL(url);

        return true;
    }

    // ==========================================
    // 30. PESQUISAR UM CONCEITO
    // ==========================================

    function pesquisarConceito(termo) {
        const busca = normalizar(termo);

        if (!busca) {
            return [];
        }

        return conhecimento
            .filter(item =>
                item.palavras.some(palavra =>
                    normalizar(palavra).includes(busca)
                )
            )
            .map(item => ({
                palavras: [...item.palavras],
                resposta: item.resposta
            }));
    }

    // ==========================================
    // 31. LISTAR CONCEITOS
    // ==========================================

    function listarConceitos() {
        return conhecimento.map(item => ({
            assunto: item.palavras[0],
            resposta: item.resposta
        }));
    }

    // ==========================================
    // 32. VERIFICAR ESTADO DO MOTOR
    // ==========================================

    function verificarEstado() {
        return {
            funcionando: true,
            nome: CONFIG.nome,
            quantidadeDeConceitos: conhecimento.length,
            quantidadeDeExemplos: exemplosPerguntas.length,
            quantidadeDeMensagens: quantidadeMensagens,
            processando: processando
        };
    }

    // ==========================================
    // 33. API PÚBLICA DA ZAVEN
    // ==========================================

    return {
        perguntar: processarPergunta,

        enviarMensagem: enviarMensagem,

        novaConversa: novaConversa,

        limparConversa: limparConversa,

        adicionarConhecimento: adicionarConhecimento,

        pesquisarConceito: pesquisarConceito,

        listarConceitos: listarConceitos,

        obterHistorico: obterHistorico,

        exportarHistorico: exportarHistorico,

        obterEstatisticas: obterEstatisticas,

        verificarEstado: verificarEstado
    };

})();

// ==========================================
// 34. DISPONIBILIZAR A ZAVEN NO NAVEGADOR
// ==========================================

window.ZAVEN = ZAVEN;

// ==========================================
// 35. MENSAGEM DE INICIALIZAÇÃO
// ==========================================

console.log("ZAVEN AI inicializada.");

console.log(
    "Estatísticas:",
    ZAVEN.obterEstatisticas()
);
