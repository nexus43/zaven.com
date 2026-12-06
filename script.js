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
        {
            palavras: ["o que e memoria ram", "para que serve ram"],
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
        {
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
        },
        {
            palavras: ["o que e biblioteca programacao"],
            resposta: "Biblioteca é um conjunto de funções e recursos que você pode utilizar no seu código. Diferentemente de um framework, normalmente você controla quando chamar seus recursos."
        },
        {
            palavras: ["o que e node js"],
            resposta: "Node.js é um ambiente que permite executar JavaScript fora do navegador, por exemplo, para criar servidores e ferramentas."
        },
        {
            palavras: ["o que e express js"],
            resposta: "Express é um framework minimalista para Node.js que facilita a criação de servidores e APIs."
        },

        // --------------------------------------
        // BANCO DE DADOS
        // --------------------------------------

        {
            palavras: ["o que e banco de dados"],
            resposta: "Banco de dados é um sistema organizado para armazenar, consultar, atualizar e gerenciar informações."
        },
        {
            palavras: ["o que e sql"],
            resposta: "SQL é uma linguagem usada para consultar e manipular dados em bancos de dados relacionais."
        },
        {
            palavras: ["o que e mysql"],
            resposta: "MySQL é um sistema de gerenciamento de banco de dados relacional que utiliza SQL."
        },
        {
            palavras: ["o que e sqlite"],
            resposta: "SQLite é um banco de dados relacional leve que armazena seus dados em um arquivo, sem exigir um servidor separado."
        },
        {
            palavras: ["o que e tabela banco de dados"],
            resposta: "Uma tabela organiza dados em linhas e colunas. Cada linha representa um registro e cada coluna representa um campo."
        },
        {
            palavras: ["o que e chave primaria"],
            resposta: "Chave primária identifica exclusivamente cada registro de uma tabela."
        },
        {
            palavras: ["o que e chave estrangeira"],
            resposta: "Chave estrangeira cria uma relação entre tabelas ao referenciar uma chave de outra tabela."
        },
        {
            palavras: ["o que e select sql"],
            resposta: "SELECT consulta dados em uma ou mais tabelas. Exemplo: SELECT * FROM usuarios;"
        },
        {
            palavras: ["o que e insert sql"],
            resposta: "INSERT adiciona registros a uma tabela. Exemplo: INSERT INTO usuarios (nome) VALUES ('Ana');"
        },
        {
            palavras: ["o que e update sql"],
            resposta: "UPDATE altera registros existentes. É importante usar WHERE quando quiser limitar quais registros serão alterados."
        },
        {
            palavras: ["o que e delete sql"],
            resposta: "DELETE remove registros de uma tabela. Use WHERE para limitar quais registros serão removidos."
        },

        // --------------------------------------
        // GIT E GITHUB
        // --------------------------------------

        {
            palavras: ["o que e git"],
            resposta: "Git é um sistema de controle de versão que registra mudanças em arquivos e permite acompanhar a evolução de projetos."
        },
        {
            palavras: ["o que e github"],
            resposta: "GitHub é uma plataforma para hospedar repositórios Git, colaborar em projetos e compartilhar código."
        },
        {
            palavras: ["o que e repositorio"],
            resposta: "Repositório é um local onde os arquivos de um projeto e seu histórico de alterações são armazenados."
        },
        {
            palavras: ["o que e commit"],
            resposta: "Commit é um registro de alterações em um repositório Git, acompanhado de uma mensagem que descreve as mudanças."
        },
        {
            palavras: ["o que e branch"],
            resposta: "Branch é uma linha independente de desenvolvimento dentro de um repositório Git."
        },
        {
            palavras: ["o que e github pages"],
            resposta: "GitHub Pages permite publicar sites estáticos diretamente a partir de um repositório GitHub."
        },
        {
            palavras: ["como publicar site github pages"],
            resposta: "Crie um repositório, envie os arquivos do site e abra Settings, depois Pages. Escolha a origem da publicação e salve. A disponibilidade e as opções podem variar conforme o repositório."
        },
        {
            palavras: ["o que e readme"],
            resposta: "README é um arquivo de documentação, normalmente chamado README.md, que explica o objetivo, instalação e uso de um projeto."
        },

        // --------------------------------------
        // SEGURANÇA DIGITAL
        // --------------------------------------

        {
            palavras: ["o que e ciberseguranca"],
            resposta: "Cibersegurança é a área que protege computadores, redes, sistemas e informações contra acessos indevidos, fraudes e ataques digitais."
        },
        {
            palavras: ["o que e seguranca da informacao"],
            resposta: "Segurança da informação busca proteger a confidencialidade, integridade e disponibilidade das informações."
        },
        {
            palavras: ["o que e phishing"],
            resposta: "Phishing é uma fraude em que alguém tenta enganar uma pessoa para obter dados, senhas ou outras informações. Desconfie de links inesperados e confirme o endereço do site."
        },
        {
            palavras: ["o que e malware"],
            resposta: "Malware é um software criado para realizar ações maliciosas, como roubar dados, prejudicar sistemas ou obter acesso indevido."
        },
        {
            palavras: ["o que e ransomware"],
            resposta: "Ransomware é um tipo de malware que bloqueia ou criptografa arquivos e tenta extorquir a vítima. Backups e atualizações ajudam na prevenção."
        },
        {
            palavras: ["o que e firewall"],
            resposta: "Firewall é um sistema que controla o tráfego de rede com base em regras de segurança."
        },
        {
            palavras: ["o que e criptografia"],
            resposta: "Criptografia transforma informações em dados que só podem ser interpretados corretamente com a chave apropriada."
        },
        {
            palavras: ["o que e autenticacao"],
            resposta: "Autenticação é o processo de verificar a identidade de um usuário ou sistema."
        },
        {
            palavras: ["o que e autenticacao dois fatores"],
            resposta: "Autenticação de dois fatores adiciona uma segunda etapa de verificação além da senha, aumentando a proteção da conta."
        },
        {
            palavras: ["o que e hash"],
            resposta: "Hash é o resultado de uma função que transforma uma entrada em uma sequência de tamanho definido pelo algoritmo. É usado, entre outras coisas, para verificar integridade e armazenar senhas de forma apropriada."
        },
        {
            palavras: ["como proteger minha conta"],
            resposta: "Use senhas únicas e fortes, ative autenticação de dois fatores, mantenha seus dispositivos atualizados e não compartilhe códigos de verificação."
        },
        {
            palavras: ["como criar senha segura"],
            resposta: "Prefira uma senha longa, exclusiva e difícil de adivinhar. Um gerenciador de senhas pode ajudar a criar e guardar senhas diferentes."
        },

        // --------------------------------------
        // APIs
        // --------------------------------------

        {
            palavras: ["o que e api"],
            resposta: "API é uma interface que permite que programas diferentes se comuniquem seguindo regras definidas."
        },
        {
            palavras: ["para que serve api"],
            resposta: "APIs permitem integrar sistemas. Por exemplo, um site pode consultar uma API para receber informações de clima ou dados de usuários."
        },
        {
            palavras: ["o que e rest api"],
            resposta: "Uma API REST utiliza recursos identificados por URLs e métodos HTTP, como GET, POST, PUT, PATCH e DELETE."
        },
        {
            palavras: ["o que e endpoint"],
            resposta: "Endpoint é um endereço específico de uma API que permite acessar determinado recurso ou executar uma operação."
        },
        {
            palavras: ["o que e request"],
            resposta: "Request é uma solicitação enviada a um servidor, normalmente contendo método, endereço, cabeçalhos e, em alguns casos, um corpo."
        },
        {
            palavras: ["o que e response"],
            resposta: "Response é a resposta enviada pelo servidor após receber e processar uma solicitação."
        },

        // --------------------------------------
        // DESENVOLVIMENTO DE SOFTWARE
        // --------------------------------------

        {
            palavras: ["o que e algoritmo"],
            resposta: "Algoritmo é uma sequência organizada de passos para resolver um problema ou realizar uma tarefa."
        },
        {
            palavras: ["o que e logica de programacao"],
            resposta: "Lógica de programação é a capacidade de organizar instruções, condições e operações para resolver problemas por meio de código."
        },
        {
            palavras: ["o que e bug"],
            resposta: "Bug é um erro ou comportamento inesperado em um programa."
        },
        {
            palavras: ["o que e debug"],
            resposta: "Debug é o processo de investigar e corrigir erros em um programa."
        },
        {
            palavras: ["o que e compilador"],
            resposta: "Compilador é um programa que traduz código-fonte para outra representação, frequentemente código de máquina ou código intermediário."
        },
        {
            palavras: ["o que e interpretador"],
            resposta: "Interpretador é um programa que executa código ou instruções por meio de um ambiente de interpretação."
        },
        {
            palavras: ["o que e ide"],
            resposta: "IDE é um ambiente integrado de desenvolvimento que pode reunir editor de código, ferramentas de execução, depuração e outros recursos."
        },
        {
            palavras: ["o que e vscode"],
            resposta: "Visual Studio Code é um editor de código que oferece extensões, terminal integrado, depuração e recursos para várias linguagens."
        },
        {
            palavras: ["o que e algoritmo de busca"],
            resposta: "Algoritmo de busca é um método usado para localizar um item em uma coleção de dados."
        },
        {
            palavras: ["o que e recursao"],
            resposta: "Recursão acontece quando uma função chama a si mesma para resolver partes menores de um problema. É importante definir uma condição de parada."
        },
        {
            palavras: ["o que e orientacao a objetos"],
            resposta: "Programação orientada a objetos organiza o código usando classes e objetos, que podem reunir dados e comportamentos."
        },
        {
            palavras: ["o que e teste de software"],
            resposta: "Teste de software verifica se um programa funciona conforme o esperado e ajuda a encontrar erros."
        },
        {
            palavras: ["o que e controle de versao"],
            resposta: "Controle de versão registra mudanças em arquivos ao longo do tempo e facilita comparar, recuperar e compartilhar versões."
        },

        // --------------------------------------
        // INTELIGÊNCIA ARTIFICIAL
        // --------------------------------------

        {
            palavras: ["o que e inteligencia artificial"],
            resposta: "Inteligência artificial é uma área da computação que desenvolve sistemas capazes de executar tarefas que normalmente exigem capacidades associadas à inteligência humana."
        },
        {
            palavras: ["o que e machine learning"],
            resposta: "Machine learning é uma área da inteligência artificial em que sistemas identificam padrões a partir de dados para realizar previsões ou decisões."
        },
        {
            palavras: ["o que e deep learning"],
            resposta: "Deep learning é uma área de machine learning que utiliza redes neurais com várias camadas."
        },
        {
            palavras: ["o que e rede neural"],
            resposta: "Rede neural é um modelo computacional inspirado de forma simplificada em redes de neurônios. Ela é formada por unidades conectadas que processam informações."
        },
        {
            palavras: ["o que e treinamento de ia"],
            resposta: "Treinamento de IA é o processo de ajustar os parâmetros de um modelo usando dados e métodos de otimização para que ele aprenda padrões."
        },
        {
            palavras: ["o que e dataset"],
            resposta: "Dataset é um conjunto organizado de dados usado para análise, testes ou treinamento de sistemas."
        },
        {
            palavras: ["o que e token ia"],
            resposta: "Token é uma unidade de texto processada por um modelo de linguagem. Pode representar uma palavra, parte de uma palavra ou um símbolo."
        },
        {
            palavras: ["o que e llm"],
            resposta: "LLM significa Large Language Model, ou grande modelo de linguagem. É um modelo treinado com grandes quantidades de dados textuais para compreender e gerar linguagem."
        },
        {
            palavras: ["o que e modelo de linguagem"],
            resposta: "Modelo de linguagem é um sistema treinado para estimar padrões e relações entre partes de texto e, em muitos casos, gerar respostas."
        },
        {
            palavras: ["como criar uma ia"],
            resposta: "Para criar uma IA, primeiro defina o problema. Depois escolha uma abordagem, organize dados, desenvolva ou selecione um modelo, avalie os resultados e integre o sistema a uma aplicação. Um banco de perguntas e respostas pode criar um assistente simples, mas não equivale ao treinamento de um grande modelo de linguagem."
        },
        {
            palavras: ["ia aprende com exemplos"],
            resposta: "Modelos de machine learning podem aprender padrões a partir de exemplos durante o treinamento. Um programa comum que apenas procura palavras em uma lista não aprende automaticamente: ele consulta regras e dados já escritos."
        },

        // --------------------------------------
        // COMANDOS E TERMINAL
        // --------------------------------------

        {
            palavras: ["o que e terminal"],
            resposta: "Terminal é uma interface de texto usada para executar comandos e interagir com o sistema operacional ou ferramentas de desenvolvimento."
        },
        {
            palavras: ["o que e cmd"],
            resposta: "CMD é o Prompt de Comando do Windows, uma interface que permite executar comandos do sistema."
        },
        {
            palavras: ["o que e powershell"],
            resposta: "PowerShell é um ambiente de linha de comando e linguagem de automação desenvolvido pela Microsoft."
        },
        {
            palavras: ["o que e bash"],
            resposta: "Bash é um interpretador de comandos muito utilizado em sistemas Linux e em outros ambientes Unix."
        },
        {
            palavras: ["o que faz pwd"],
            resposta: "pwd mostra o diretório atual no terminal."
        },
        {
            palavras: ["o que faz ls"],
            resposta: "ls lista arquivos e pastas no diretório atual em sistemas que usam esse comando."
        },
        {
            palavras: ["o que faz cd"],
            resposta: "cd muda o diretório atual do terminal."
        },
        {
            palavras: ["o que faz mkdir"],
            resposta: "mkdir cria uma nova pasta."
        },
        {
            palavras: ["o que faz clear"],
            resposta: "clear limpa o conteúdo visível do terminal em ambientes que oferecem esse comando."
        },

        // --------------------------------------
        // EXTENSÕES DE ARQUIVOS
        // --------------------------------------

        {
            palavras: ["o que e html arquivo"],
            resposta: "Arquivos HTML normalmente usam a extensão .html e guardam a estrutura de páginas web."
        },
        {
            palavras: ["o que e arquivo css"],
            resposta: "Arquivos CSS normalmente usam a extensão .css e guardam as regras de estilo de páginas web."
        },
        {
            palavras: ["o que e arquivo javascript"],
            resposta: "Arquivos JavaScript normalmente usam a extensão .js."
        },
        {
            palavras: ["o que e arquivo python"],
            resposta: "Arquivos Python normalmente usam a extensão .py."
        },
        {
            palavras: ["o que e arquivo php"],
            resposta: "Arquivos PHP normalmente usam a extensão .php."
        },
        {
            palavras: ["o que e arquivo json"],
            resposta: "Arquivos JSON normalmente usam a extensão .json."
        },
        {
            palavras: ["o que e arquivo md"],
            resposta: "Arquivos .md são arquivos Markdown, usados para escrever documentação formatada em texto."
        },

        // --------------------------------------
        // CRIAÇÃO DE SITES
        // --------------------------------------

        {
            palavras: ["como criar um site"],
            resposta: "Para criar um site simples, você pode começar com três arquivos: index.html para a estrutura, style.css para a aparência e script.js para as interações."
        },
        {
            palavras: ["quais arquivos site"],
            resposta: "Uma estrutura inicial comum é: index.html, style.css e script.js. Projetos maiores podem ter pastas para imagens, fontes, componentes e outros recursos."
        },
        {
            palavras: ["o que e index html"],
            resposta: "index.html costuma ser o arquivo principal de uma página ou site estático."
        },
        {
            palavras: ["como conectar css html"],
            resposta: "Dentro da tag head do HTML, use: <link rel='stylesheet' href='style.css'>."
        },
        {
            palavras: ["como conectar javascript html"],
            resposta: "Você pode conectar JavaScript com <script src='script.js' defer></script>, normalmente antes do fechamento da tag body ou no head usando defer."
        },
        {
            palavras: ["o que e localstorage"],
            resposta: "localStorage permite guardar pequenos dados no navegador, mantendo-os mesmo após fechar a página. Não é indicado para guardar senhas ou informações sensíveis."
        },
        {
            palavras: ["o que e sessionstorage"],
            resposta: "sessionStorage guarda dados no navegador durante a sessão daquela aba. Os dados normalmente são removidos quando a sessão termina."
        },
        {
            palavras: ["o que e github pages limitacao"],
            resposta: "GitHub Pages hospeda sites estáticos. Ele não executa diretamente código de servidor como PHP, Python ou Node.js."
        },

        // --------------------------------------
        // MATEMÁTICA BÁSICA PARA CÓDIGO
        // --------------------------------------

        {
            palavras: ["o que significa mais programacao"],
            resposta: "O operador + pode somar números ou juntar textos, dependendo da linguagem e dos tipos de dados."
        },
        {
            palavras: ["o que significa menos programacao"],
            resposta: "O operador - representa subtração em operações matemáticas."
        },
        {
            palavras: ["o que significa asterisco programacao"],
            resposta: "Em muitas linguagens, * representa multiplicação. Em outros contextos, pode ter outros significados."
        },
        {
            palavras: ["o que significa barra programacao"],
            resposta: "Em muitas linguagens, / representa divisão. Em caminhos e expressões regulares, pode ter outros usos."
        },
        {
            palavras: ["o que significa igual igual"],
            resposta: "Em JavaScript, == compara valores com conversão de tipo. === compara valor e tipo, sendo geralmente preferível para comparações."
        },
        {
            palavras: ["o que significa diferente"],
            resposta: "Em JavaScript, !== verifica se dois valores são diferentes ou possuem tipos diferentes."
        }
    ];

    // ==========================================
    // 6. EXEMPLOS DE CÓDIGO
    // ==========================================

    const exemplosCodigo = {

        html: {
            titulo: "HTML básico",
            codigo: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Meu site</title>
</head>
<body>
    <h1>Olá, mundo!</h1>
    <p>Meu primeiro site.</p>
</body>
</html>`
        },

        css: {
            titulo: "CSS básico",
            codigo: `body {
    background: #101010;
    color: white;
    font-family: Arial, sans-serif;
}

h1 {
    color: #438cff;
}

p {
    font-size: 16px;
}`
        },

        javascript: {
            titulo: "JavaScript básico",
            codigo: `const nome = "Ana";

function saudacao() {
    return "Olá, " + nome + "!";
}

console.log(saudacao());`
        },

        python: {
            titulo: "Python básico",
            codigo: `nome = input("Digite seu nome: ")

def saudacao(nome):
    return "Olá, " + nome

print(saudacao(nome))`
        },

        php: {
            titulo: "PHP básico",
            codigo: `<?php

$nome = "Ana";

function saudacao($nome) {
    return "Olá, " . $nome;
}

echo saudacao($nome);

?>`
        },

        sql: {
            titulo: "SQL básico",
            codigo: `CREATE TABLE usuarios (
    id INTEGER PRIMARY KEY,
    nome VARCHAR(100),
    email VARCHAR(150)
);

INSERT INTO usuarios (nome, email)
VALUES ('Ana', 'ana@example.com');

SELECT * FROM usuarios;`
        },

        json: {
            titulo: "JSON básico",
            codigo: `{
    "nome": "Ana",
    "idade": 20,
    "ativo": true,
    "linguagens": [
        "HTML",
        "CSS",
        "JavaScript"
    ]
}`
        },

        node: {
            titulo: "Node.js básico",
            codigo: `const http = require("http");

const servidor = http.createServer((req, res) => {
    res.writeHead(200, {
        "Content-Type": "text/plain; charset=utf-8"
    });

    res.end("Olá do servidor!");
});

servidor.listen(3000);`
        },

        python_lista: {
            titulo: "Lista Python",
            codigo: `frutas = ["maçã", "uva", "banana"]

for fruta in frutas:
    print(fruta)`
        },

        javascript_array: {
            titulo: "Array JavaScript",
            codigo: `const linguagens = [
    "JavaScript",
    "Python",
    "PHP"
];

linguagens.forEach((linguagem) => {
    console.log(linguagem);
});`
        },

        javascript_evento: {
            titulo: "Evento de clique",
            codigo: `const botao = document.getElementById("meuBotao");

botao.addEventListener("click", () => {
    alert("Botão clicado!");
});`
        },

        javascript_input: {
            titulo: "Ler um input",
            codigo: `const campo = document.getElementById("nome");
const botao = document.getElementById("enviar");

botao.addEventListener("click", () => {
    const valor = campo.value;
    console.log(valor);
});`
        },

        python_funcao: {
            titulo: "Função Python",
            codigo: `def somar(a, b):
    resultado = a + b
    return resultado

total = somar(10, 5)

print(total)`
        },

        python_dicionario: {
            titulo: "Dicionário Python",
            codigo: `usuario = {
    "nome": "Ana",
    "idade": 20,
    "cidade": "São Paulo"
}

print(usuario["nome"])`
        },

        python_datetime: {
            titulo: "Data e hora Python",
            codigo: `import datetime

agora = datetime.datetime.now()

print(agora)
print(agora.date())
print(agora.time())`
        },

        css_flexbox: {
            titulo: "CSS Flexbox",
            codigo: `.container {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
}`
        },

        css_grid: {
            titulo: "CSS Grid",
            codigo: `.container {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 16px;
}`
        },

        fetch: {
            titulo: "Buscar dados de uma API",
            codigo: `async function carregarDados() {
    try {
        const resposta = await fetch(
            "https://jsonplaceholder.typicode.com/posts"
        );

        if (!resposta.ok) {
            throw new Error("Falha na solicitação");
        }

        const dados = await resposta.json();

        console.log(dados);

    } catch (erro) {
        console.error("Erro:", erro.message);
    }
}

carregarDados();`
        }
    };

    // ==========================================
    // 7. RECONHECIMENTO DE CÓDIGO
    // ==========================================

    function identificarCodigo(texto) {
        const t = normalizar(texto);

        if (t.includes("exemplo") || t.includes("codigo") || t.includes("como fazer")) {

            if (t.includes("html")) return "html";
            if (t.includes("css") && t.includes("grid")) return "css_grid";
            if (t.includes("css") && t.includes("flex")) return "css_flexbox";
            if (t.includes("css")) return "css";

            if (t.includes("python") && t.includes("datetime")) return "python_datetime";
            if (t.includes("python") && t.includes("dicionario")) return "python_dicionario";
            if (t.includes("python") && t.includes("lista")) return "python_lista";
            if (t.includes("python") && t.includes("funcao")) return "python_funcao";
            if (t.includes("python")) return "python";

            if (t.includes("php")) return "php";
            if (t.includes("sql")) return "sql";
            if (t.includes("json")) return "json";
            if (t.includes("node")) return "node";

            if (t.includes("api") || t.includes("fetch")) return "fetch";

            if (t.includes("input") && t.includes("javascript")) return "javascript_input";
            if (t.includes("evento") || t.includes("clique")) return "javascript_evento";
            if (t.includes("array") && t.includes("javascript")) return "javascript_array";
            if (t.includes("javascript")) return "javascript";
        }

        return null;
    }

    // ==========================================
    // 8. PONTUAÇÃO DE SEMELHANÇA
    // ==========================================

    function calcularPontuacao(pergunta, palavrasChave) {
        const texto = normalizar(pergunta);
        const palavras = separarPalavras(texto);

        let pontos = 0;

        for (const chaveOriginal of palavrasChave) {
            const chave = normalizar(chaveOriginal);

            if (texto === chave) {
                pontos += 15;
                continue;
            }

            if (texto.includes(chave)) {
                pontos += 8;
                continue;
            }

            const partes = separarPalavras(chave);

            let correspondencias = 0;

            for (const parte of partes) {
                if (palavras.includes(parte)) {
                    correspondencias++;
                }
            }

            if (partes.length > 0) {
                pontos += (correspondencias / partes.length) * 5;
            }
        }

        return pontos;
    }

    // ==========================================
    // 9. ENCONTRAR RESPOSTA
    // ==========================================

    function procurarResposta(pergunta) {
        const texto = expandirAbreviacoes(pergunta);

        let melhorResposta = null;
        let maiorPontuacao = 0;

        for (const item of conhecimento) {
            const pontuacao = calcularPontuacao(
                texto,
                item.palavras
            );

            if (pontuacao > maiorPontuacao) {
                maiorPontuacao = pontuacao;
                melhorResposta = item.resposta;
            }
        }

        if (maiorPontuacao >= 5 && melhorResposta) {
            return melhorResposta;
        }

        return null;
    }

    // ==========================================
    // 10. OPERAÇÕES MATEMÁTICAS SIMPLES
    // ==========================================

    function resolverMatematica(pergunta) {
        const texto = normalizar(pergunta);

        const expressao = texto.match(
            /(-?\d+(?:[.,]\d+)?)\s*([+\-*/])\s*(-?\d+(?:[.,]\d+)?)/
        );

        if (!expressao) return null;

        const a = Number(expressao[1].replace(",", "."));
        const operador = expressao[2];
        const b = Number(expressao[3].replace(",", "."));

        let resultado;

        switch (operador) {
            case "+":
                resultado = a + b;
                break;

            case "-":
                resultado = a - b;
                break;

            case "*":
                resultado = a * b;
                break;

            case "/":
                if (b === 0) {
                    return "Não é possível dividir um número por zero.";
                }

                resultado = a / b;
                break;

            default:
                return null;
        }

        return "O resultado é: " + resultado;
    }

    // ==========================================
    // 11. RESPOSTAS ESPECIAIS
    // ==========================================

    function respostaEspecial(pergunta) {
        const texto = normalizar(pergunta);

        if (
            texto.includes("quantas mensagens") ||
            texto.includes("limite de mensagens")
        ) {
            return `O limite desta conversa é de ${CONFIG.maxMensagens} mensagens enviadas pelo usuário.`;
        }

        if (
            texto.includes("quem criou voce") ||
            texto.includes("quem desenvolveu voce")
        ) {
            return "Fui implementada em JavaScript como um projeto de assistente digital chamado ZAVEN.";
        }

        if (
            texto.includes("voce aprende") ||
            texto.includes("aprender sozinha") ||
            texto.includes("aprende comigo")
        ) {
            return "Nesta versão, eu consulto uma base de conhecimento programada. Não treino um modelo neural nem aprendo automaticamente com as conversas.";
        }

        if (
            texto.includes("qual linguagem aprender") ||
            texto.includes("qual linguagem de programacao")
        ) {
            return "Depende do seu objetivo. HTML, CSS e JavaScript são uma boa combinação para sites. Python é uma opção versátil para automação e programação geral. PHP também é usado no desenvolvimento web.";
        }

        if (
            texto.includes("criar uma ia igual chatgpt") ||
            texto.includes("criar ia igual voce")
        ) {
            return "Criar um sistema parecido com um grande modelo de linguagem exige dados, treinamento, redes neurais, infraestrutura e muitos recursos computacionais. Um assistente com perguntas e respostas é um primeiro projeto, mas tem capacidades bem diferentes.";
        }

        return null;
    }

    // ==========================================
    // 12. GERADOR DE RESPOSTAS
    // ==========================================

    function gerarResposta(pergunta) {
        const texto = normalizar(pergunta);

        if (!texto) {
            return "Digite uma pergunta para eu poder ajudar.";
        }

        const matematica = resolverMatematica(texto);

        if (matematica) {
            return matematica;
        }

        const codigo = identificarCodigo(texto);

        if (codigo && exemplosCodigo[codigo]) {
            return (
                "Aqui está um exemplo de " +
                exemplosCodigo[codigo].titulo +
                ":\n\n" +
                exemplosCodigo[codigo].codigo
            );
        }

        const especial = respostaEspecial(texto);

        if (especial) {
            return especial;
        }

        const resposta = procurarResposta(texto);

        if (resposta) {
            return resposta;
        }

        return CONFIG.respostaDesconhecida;
    }

    // ==========================================
    // 13. CRIAÇÃO DE MENSAGENS
    // ==========================================

    function criarMensagem(texto, tipo) {
        const mensagem = document.createElement("div");

        mensagem.className = "message " + tipo;

        const avatar = document.createElement("div");
        avatar.className = "avatar";
        avatar.textContent = tipo === "user" ? "U" : "Z";

        const conteudo = document.createElement("div");
        conteudo.className = "message-content";

        const textoElemento = document.createElement("div");
        textoElemento.className = "message-text";

        textoElemento.textContent = texto;

        conteudo.appendChild(textoElemento);
        mensagem.appendChild(avatar);
        mensagem.appendChild(conteudo);

        if (messages) {
            messages.appendChild(mensagem);
            messages.scrollTop = messages.scrollHeight;
        }

        return mensagem;
    }

    // ==========================================
    // 14. HISTÓRICO
    // ==========================================

    function adicionarHistorico(tipo, texto) {
        historico.push({
            tipo,
            texto,
            data: new Date().toISOString()
        });

        if (historico.length > CONFIG.maxHistorico) {
            historico.shift();
        }
    }

    // ==========================================
    // 15. CONTADOR DE MENSAGENS
    // ==========================================

    function atualizarContador() {
        const restante = Math.max(
            0,
            CONFIG.maxMensagens - quantidadeMensagens
        );

        if (usage) {
            usage.textContent =
                `${quantidadeMensagens}/${CONFIG.maxMensagens}`;
        }

        if (limitMessage) {
            limitMessage.classList.toggle(
                "hidden",
                restante > 0
            );
        }

        if (input) {
            input.disabled =
                restante <= 0 || processando;
        }

        if (sendButton) {
            sendButton.disabled =
                restante <= 0 || processando;
        }
    }

    // ==========================================
    // 16. ENVIAR MENSAGEM
    // ==========================================

    function enviarMensagem() {
        if (!input || processando) return;

        const pergunta = input.value.trim();

        if (!pergunta) return;

        if (quantidadeMensagens >= CONFIG.maxMensagens) {
            atualizarContador();
            return;
        }

        quantidadeMensagens++;

        processando = true;

        if (welcome) {
            welcome.classList.add("hidden");
        }

        criarMensagem(pergunta, "user");

        adicionarHistorico("user", pergunta);

        input.value = "";

        atualizarContador();

        // A resposta é calculada localmente.
        // Nenhum modelo externo é carregado.

        setTimeout(() => {
            const resposta = gerarResposta(pergunta);

            criarMensagem(resposta, "assistant");

            adicionarHistorico("assistant", resposta);

            processando = false;

            atualizarContador();

            if (input && quantidadeMensagens < CONFIG.maxMensagens) {
                input.focus();
            }

        }, 350);
    }

    // ==========================================
    // 17. NOVA CONVERSA
    // ==========================================

    function novaConversa() {
        quantidadeMensagens = 0;
        historico = [];
        processando = false;

        if (messages) {
            messages.innerHTML = "";
        }

        if (welcome) {
            welcome.classList.remove("hidden");
        }

        if (limitMessage) {
            limitMessage.classList.add("hidden");
        }

        atualizarContador();

        if (input) {
            input.value = "";
            input.focus();
        }
    }

    // ==========================================
    // 18. EVENTOS DOS BOTÕES
    // ==========================================

    if (sendButton) {
        sendButton.addEventListener("click", enviarMensagem);
    }

    if (input) {
        input.addEventListener("keydown", event => {
            if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                enviarMensagem();
            }
        });
    }

    if (newChatButton) {
        newChatButton.addEventListener("click", novaConversa);
    }

    if (clearChatButton) {
        clearChatButton.addEventListener("click", novaConversa);
    }

    if (newChatFromLimit) {
        newChatFromLimit.addEventListener("click", novaConversa);
    }

    // ==========================================
    // 19. PERGUNTAS SUGERIDAS
    // ==========================================

    document.querySelectorAll("[data-prompt]").forEach(botao => {
        botao.addEventListener("click", () => {
            if (!input) return;

            input.value = botao.dataset.prompt || "";

            enviarMensagem();
        });
    });

    // ==========================================
    // 20. INICIALIZAÇÃO
    // ==========================================

    function iniciar() {
        atualizarContador();

        if (welcome && !welcome.textContent.trim()) {
            welcome.textContent = CONFIG.mensagemInicial;
        }

        if (input) {
            input.focus();
        }

        console.info("ZAVEN inicializada.");
        console.info("Motor local de conhecimento ativo.");
        console.info("Nenhum modelo externo será carregado.");
        console.info("Total de entradas de conhecimento:", conhecimento.length);
        console.info("Total de exemplos de código:", Object.keys(exemplosCodigo).length);
    }

    iniciar();

    // ==========================================
    // 21. INTERFACE PÚBLICA
    // ==========================================

    return {
        enviarMensagem,
        novaConversa,
        gerarResposta,

        consultar(pergunta) {
            return gerarResposta(pergunta);
        },

        obterHistorico() {
            return [...historico];
        },

        obterEstatisticas() {
            return {
                mensagensEnviadas: quantidadeMensagens,
                limite: CONFIG.maxMensagens,
                entradasConhecimento: conhecimento.length,
                exemplosCodigo: Object.keys(exemplosCodigo).length,
                modeloExterno: false
            };
        }
    };

})();

// ==========================================
// 22. ACESSO PARA TESTES NO NAVEGADOR
// ==========================================

window.ZAVEN = ZAVEN;
